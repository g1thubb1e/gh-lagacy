from __future__ import annotations

import asyncio
from collections.abc import AsyncGenerator
from collections import Counter
from contextlib import suppress
from dataclasses import dataclass
import hashlib
import json
from datetime import datetime, timezone
from types import SimpleNamespace
from typing import Any
from uuid import uuid4

from fastapi import Request
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import ValidationError

from app.core.observability import Timer, log_event
from app.ai.ai_config import get_model
from app.ai.ai_service import OpenAIService
from app.generate.generate_dto import GenerateRequest
from app.generate.generate_gateway import GitHubService, PrivateRepositoryUnsupportedError
from app.generate.generate_ingest import post_generated_diagram_json
from app.generate.generate_repository import DiagramStateRepository
from app.graph.graph_dto import DiagramGraph
from app.graph.graph_service import (
    MAX_GRAPH_ATTEMPTS,
    build_file_tree_lookup,
    compile_diagram_graph,
    format_graph_validation_feedback,
    validate_diagram_graph,
)
from app.mermaid.mermaid_service import validate_mermaid_syntax
from app.prompts import SYSTEM_FIRST_PROMPT, SYSTEM_GRAPH_PROMPT
from app.pricing.pricing_estimator import estimate_generation_cost
from app.pricing.pricing_service import (
    EXPLANATION_MAX_OUTPUT_TOKENS,
    GRAPH_MAX_OUTPUT_TOKENS,
    create_cost_summary,
    sum_generation_usage,
)

openai_service = OpenAIService()
diagram_state_repository = DiagramStateRepository()


class _ClientDisconnectedError(Exception):
    pass


DEFAULT_OPENAI_KEY_QUOTA_EXHAUSTED_ERROR = (
    "OpenAI API key's quota has been exhausted. "
    "Please retry later or contact the server admin."
)

GENERIC_GENERATION_ERROR_MESSAGE = "Generation failed. Please retry generation."
GENERIC_COST_ESTIMATION_ERROR_MESSAGE = "Failed to estimate generation cost."
GENERIC_GRAPH_VALIDATION_ERROR_MESSAGE = "Graph generation remained invalid after retry attempts. Please retry generation."
GENERIC_COMPILER_VALIDATION_ERROR_MESSAGE = "Compiled Mermaid failed validation."
HARD_GENERATION_INPUT_TOKEN_LIMIT = 500_000
CONDENSE_FILE_TREE_LIMIT = 1500
PRIVATE_REPOSITORY_UNSUPPORTED_MESSAGE = (
    "Private repositories are not supported. Please use a public repository."
)

MODULE_DETECTION_MIN_FILES = 3000
MODULE_PACKAGE_DIRS = {"packages", "modules", "apps", "libs", "plugins"}


@dataclass
class ModuleInfo:
    name: str
    prefix: str
    file_count: int
    file_tree_section: str


def _sse_message(payload: dict[str, Any]) -> str:
    return f"data: {json.dumps(payload)}\n\n"


def _safe_len(value: Any) -> int:
    if isinstance(value, (str, list, dict)):
        return len(value)
    if isinstance(value, bytes):
        return len(value)
    return 0


def _safe_hash(value: Any) -> str:
    if value is None:
        return ""
    raw = str(value).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:16]


def _safe_error_type(exc: BaseException) -> str:
    return type(exc).__name__


def _repo_log_fields(
    parsed: GenerateRequest,
    audit: dict[str, Any],
) -> dict[str, Any]:
    return {
        "username": parsed.username,
        "repo": parsed.repo,
        "commit_sha": parsed.commit_sha,
        "owner_repo": f"{parsed.username}/{parsed.repo}",
        "generation_run_id": parsed.generation_run_id,
    }


def _timeline(audit: dict[str, Any], status: str, message: str) -> dict[str, Any]:
    timeline = audit.get("timeline", [])
    timeline.append({"status": status, "message": message, "timestamp": _now_iso()})
    audit["timeline"] = timeline
    return audit


def _set_failure(
    audit: dict[str, Any],
    *,
    failure_stage: str,
    validation_error: str,
) -> dict[str, Any]:
    audit["failureStage"] = failure_stage
    audit["validationError"] = validation_error
    audit["succeeded"] = False
    audit["finishedAt"] = _now_iso()
    return audit


def _set_success(audit: dict[str, Any]) -> dict[str, Any]:
    audit["succeeded"] = True
    audit["finishedAt"] = _now_iso()
    return audit


def _set_final_cost(audit: dict[str, Any], final_cost: dict[str, Any]) -> dict[str, Any]:
    audit["finalCost"] = final_cost
    return audit


def _append_stage_usage(
    audit: dict[str, Any],
    stage_usage: dict[str, Any],
) -> dict[str, Any]:
    stage_usages = audit.get("stageUsages", [])
    stage_usages.append(stage_usage)
    audit["stageUsages"] = stage_usages
    return audit


def _condense_file_tree(file_tree: str) -> str:
    lines = [line.strip() for line in file_tree.splitlines() if line.strip()]
    if len(lines) <= CONDENSE_FILE_TREE_LIMIT:
        return file_tree
    max_depth = 5
    groups: dict[str, list[str]] = {}
    for depth in range(max_depth, 0, -1):
        groups = {}
        for path in lines:
            parts = path.split("/")
            key = "/".join(parts[:depth]) if len(parts) >= depth else path
            groups.setdefault(key, []).append(path)
        if len(groups) <= CONDENSE_FILE_TREE_LIMIT:
            break
    result_lines: list[str] = []
    for prefix, files in sorted(groups.items()):
        result_lines.append(f"{prefix}/ ({len(files)} files)")
    return "\n".join(result_lines)


def _detect_modules(file_tree: str) -> list[ModuleInfo]:
    lines = [line.strip() for line in file_tree.splitlines() if line.strip()]
    if len(lines) < MODULE_DETECTION_MIN_FILES:
        return []
    prefix_groups: dict[str, list[str]] = {}
    for path in lines:
        parts = path.split("/")
        if len(parts) >= 2 and parts[0] in MODULE_PACKAGE_DIRS:
            key = f"{parts[0]}/{parts[1]}"
        else:
            key = parts[0]
        prefix_groups.setdefault(key, []).append(path)
    modules: list[ModuleInfo] = []
    for prefix, files in sorted(prefix_groups.items()):
        if len(files) >= 100:
            section = "\n".join(files)
            name = prefix.replace("/", "-")
            modules.append(ModuleInfo(name=name, prefix=prefix + "/",
                                      file_count=len(files), file_tree_section=section))
    module_prefixes = {m.prefix.rstrip("/") for m in modules}
    etc_files = [p for p in lines
                 if not any(p.startswith(pref + "/") or p == pref for pref in module_prefixes)
                 and not any(p.startswith(d + "/") for d in MODULE_PACKAGE_DIRS
                             if any(p.startswith(f"{d}/") for f in prefix_groups))]
    if etc_files and len(etc_files) >= 100:
        modules.append(ModuleInfo(name="etc", prefix="",
                                  file_count=len(etc_files), file_tree_section="\n".join(etc_files)))
    return modules


async def _generate_single_graph(
    parsed, audit, model, explanation, file_tree, full_file_tree,
    openai_service, timer, request, send, actual_usages, has_complete_measured_usage,
) -> DiagramGraph | None:
    file_tree_lookup = build_file_tree_lookup(full_file_tree)
    valid_graph: DiagramGraph | None = None
    validation_feedback: str | None = None
    previous_graph: str | None = None

    for attempt in range(1, MAX_GRAPH_ATTEMPTS + 1):
        await _ensure_client_connected(request)
        audit = _timeline(audit,
                          "graph" if attempt == 1 else "graph_retry",
                          "Planning repository graph..." if attempt == 1
                          else f"Retrying graph planning ({attempt}/{MAX_GRAPH_ATTEMPTS})...")
        log_event("generate.graph.attempt_started",
                  **_repo_log_fields(parsed, audit),
                  attempt=attempt, max_attempts=MAX_GRAPH_ATTEMPTS,
                  has_validation_feedback=validation_feedback is not None,
                  previous_graph_chars=_safe_len(previous_graph),
                  elapsed_ms=timer.elapsed_ms(), model=model)

        graph, raw_output, usage = await openai_service.generate_structured_output(
            model=model, system_prompt=SYSTEM_GRAPH_PROMPT,
            data={"explanation": explanation, "file_tree": file_tree,
                  "repo_owner": parsed.username, "repo_name": parsed.repo,
                  "previous_graph": previous_graph, "validation_feedback": validation_feedback},
            text_format=DiagramGraph, reasoning_effort="low",
            max_output_tokens=GRAPH_MAX_OUTPUT_TOKENS)

        if usage is not None:
            actual_usages.append(usage)
            audit = _append_stage_usage(audit, {"stage": "graph_attempt", "attempt": attempt,
                                                 "model": model,
                                                 "costSummary": create_cost_summary(
                                                     kind="actual", model=model, usage=usage,
                                                     approximate=False),
                                                 "createdAt": _now_iso()})

        issues = validate_diagram_graph(graph, file_tree_lookup)
        feedback = None if not issues else format_graph_validation_feedback(issues)
        audit["graphAttempts"] = [*audit.get("graphAttempts", []),
                                   {"attempt": attempt,
                                    "rawOutputChars": _safe_len(raw_output),
                                    "rawOutputHash": _safe_hash(raw_output),
                                    "nodeCount": len(graph.nodes),
                                    "edgeCount": len(graph.edges),
                                    "techStackCount": len(graph.techStacks),
                                    "validationFeedbackChars": _safe_len(feedback),
                                    "validationFeedbackHash": _safe_hash(feedback),
                                    "status": "succeeded" if not issues else "failed",
                                    "createdAt": _now_iso()}]

        if issues:
            validation_feedback = feedback
            previous_graph = raw_output
            log_event("generate.graph.validation_failed",
                      **_repo_log_fields(parsed, audit),
                      attempt=attempt, max_attempts=MAX_GRAPH_ATTEMPTS,
                      issue_count=len(issues),
                      validation_feedback_chars=_safe_len(feedback),
                      raw_output_chars=_safe_len(raw_output),
                      elapsed_ms=timer.elapsed_ms(), model=model)
            audit = _timeline(audit, "graph_validating",
                              f"Graph validation failed on attempt {attempt}/{MAX_GRAPH_ATTEMPTS}.")
            continue

        valid_graph = graph
        log_event("generate.graph.validation_succeeded",
                  **_repo_log_fields(parsed, audit),
                  attempt=attempt, max_attempts=MAX_GRAPH_ATTEMPTS,
                  node_count=len(graph.nodes), edge_count=len(graph.edges),
                  tech_stack_count=len(graph.techStacks),
                  raw_output_chars=_safe_len(raw_output),
                  usage_available=usage is not None,
                  elapsed_ms=timer.elapsed_ms(), model=model)
        audit["graph"] = _graph_payload(graph)
        audit["techStacks"] = graph.techStacks
        audit["updatedAt"] = _now_iso()
        break

    return valid_graph


async def _generate_module_graphs(
    parsed, audit, model, explanation, modules,
    github_data, openai_service, timer, request, send,
    actual_usages, has_complete_measured_usage,
) -> DiagramGraph | None:
    full_file_tree = github_data.file_tree
    file_tree_lookup = build_file_tree_lookup(full_file_tree)
    all_nodes: list = []
    all_edges: list = []
    all_groups: list = []
    all_tech_stacks: set = set()

    for mod in modules:
        log_event("generate.module.graph_started",
                  **_repo_log_fields(parsed, audit),
                  module_name=mod.name, file_count=mod.file_count)
        module_tree = _condense_file_tree(mod.file_tree_section)
        valid_graph = await _generate_single_graph(
            parsed, audit, model, explanation,
            file_tree=module_tree, full_file_tree=full_file_tree,
            openai_service=openai_service, timer=timer,
            request=request, send=send,
            actual_usages=actual_usages,
            has_complete_measured_usage=has_complete_measured_usage)
        if valid_graph is None:
            log_event("generate.module.graph_failed",
                      **_repo_log_fields(parsed, audit),
                      module_name=mod.name)
            continue
        # Prefix node/edge/group IDs to avoid collisions
        prefix = mod.name.replace("-", "_") + "_"
        for n in valid_graph.nodes:
            n.id = prefix + n.id
            all_nodes.append(n)
        for e in valid_graph.edges:
            e.from_ = prefix + e.from_
            e.to = prefix + e.to
            all_edges.append(e)
        for g in valid_graph.groups:
            g.id = prefix + g.id
            all_groups.append(g)
        all_tech_stacks.update(valid_graph.techStacks)

    if not all_nodes:
        return None

    # Merge into a single DiagramGraph
    merged = DiagramGraph(
        nodes=all_nodes[:34],
        edges=all_edges[:48],
        groups=all_groups[:10],
        techStacks=list(all_tech_stacks)[:24],
    )
    log_event("generate.module.graphs_merged",
              **_repo_log_fields(parsed, audit),
              total_nodes=len(merged.nodes),
              total_edges=len(merged.edges),
              total_groups=len(merged.groups),
              tech_stack_count=len(merged.techStacks))
    merged_payload = _graph_payload(merged)
    audit["graph"] = merged_payload
    audit["techStacks"] = merged.techStacks
    audit["updatedAt"] = _now_iso()
    return merged


async def _ensure_client_connected(request: Request) -> None:
    if await request.is_disconnected():
        raise _ClientDisconnectedError()
