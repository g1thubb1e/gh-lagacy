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
    "GitDiagram's default OpenAI key is temporarily unavailable because its "
    "upstream API quota is exhausted. I'm a solo student engineer running this "
    "free and open source, so please try again later."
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
MAX_MODULE_FILES = 500


@dataclass
class ModuleInfo:
    name: str
    prefix: str
    file_count: int
    file_tree_section: str


def _sse_message(payload: dict[str, Any]) -> str:
    return f"data: {json.dumps(payload)}\n\n"


def _safe_len(value: Any) -> int:
    if value is None:
        return 0
    return len(str(value))


def _safe_hash(value: Any) -> str:
    if value is None:
        return "none"
    return hashlib.sha256(str(value).encode("utf-8")).hexdigest()[:16]


def _safe_error_type(exc: BaseException | None) -> str:
    return exc.__class__.__name__ if exc is not None else "unknown"


def _graph_attempt_public(attempt: dict[str, Any]) -> dict[str, Any]:
    return {
        "attempt": attempt.get("attempt"),
        "status": attempt.get("status"),
        "rawOutputChars": attempt.get("rawOutputChars", 0),
        "rawOutputHash": attempt.get("rawOutputHash", "none"),
        "nodeCount": attempt.get("nodeCount"),
        "edgeCount": attempt.get("edgeCount"),
        "techStackCount": attempt.get("techStackCount"),
        "validationFeedbackChars": attempt.get("validationFeedbackChars", 0),
        "validationFeedbackHash": attempt.get("validationFeedbackHash", "none"),
        "createdAt": attempt.get("createdAt"),
    }


def _audit_public(audit: dict[str, Any] | None) -> dict[str, Any] | None:
    if audit is None:
        return None
    return {
        key: value
        for key, value in audit.items()
        if key not in {"graph", "compiledDiagram", "validationError", "compilerError", "graphAttempts", "explanation", "techStacks"}
    } | {"graphAttempts": [_graph_attempt_public(attempt) for attempt in audit.get("graphAttempts", [])]}


def _stream_event_payload(payload: dict[str, Any]) -> dict[str, Any]:
    event = {
        key: payload[key]
        for key in ("status", "session_id")
        if key in payload
    }
    for key in (
        "error",
        "error_code",
        "failure_stage",
        "validation_error",
        "cost_summary",
        "latest_session_audit",
    ):
        if key in payload:
            event[key] = _audit_public(payload[key]) if key == "latest_session_audit" else payload[key]
    if payload.get("status") == "explanation" and "explanation" in payload:
        event["data"] = {"explanation": payload["explanation"]}
    if payload.get("status") == "tech_stack" and "tech_stacks" in payload:
        event["data"] = {"tech_stacks": payload["tech_stacks"]}
    return event


async def _with_heartbeat(
    source: AsyncGenerator[str, None],
    *,
    interval_seconds: float = 5,
) -> AsyncGenerator[str, None]:
    pending = asyncio.create_task(source.__anext__())
    try:
        while True:
            done, _ = await asyncio.wait({pending}, timeout=interval_seconds)
            if not done:
                yield ": ping\n\n"
                continue

            try:
                yield pending.result()
            except StopAsyncIteration:
                break
            pending = asyncio.create_task(source.__anext__())
    finally:
        if not pending.done():
            pending.cancel()
            with suppress(asyncio.CancelledError):
                await pending
        await source.aclose()


def _parse_request_payload(payload: Any) -> tuple[GenerateRequest | None, str | None]:
    try:
        parsed = GenerateRequest.model_validate(payload)
        return parsed, None
    except ValidationError:
        return None, "Invalid request payload."


def _get_github_data(username: str, repo: str, commit_sha: str, github_pat: str):
    github_service = GitHubService(pat=github_pat)
    github_data = github_service.get_github_data(username, repo, commit_sha)
    return SimpleNamespace(
        default_branch=github_data.default_branch,
        commit_sha=github_data.commit_sha,
        file_tree=github_data.file_tree,
        readme=github_data.readme,
        is_private=False,
        stargazer_count=github_data.stargazer_count,
    )


def _condense_file_tree(file_tree: str) -> str:
    lines = [line.strip() for line in file_tree.splitlines() if line.strip()]
    if len(lines) <= CONDENSE_FILE_TREE_LIMIT:
        return file_tree

    # Find the deepest directory level that keeps groups under the limit
    max_depth = 5
    groups: dict[str, list[str]] = {}
    for depth in range(max_depth, 0, -1):
        groups: dict[str, list[str]] = {}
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

def _split_large_module(module: ModuleInfo, depth: int = 0) -> list[ModuleInfo]:
    """Recursively split a module into smaller sub-modules if it exceeds MAX_MODULE_FILES.
    Splits by next-level subdirectory; stops when no meaningful split is possible."""
    if module.file_count <= MAX_MODULE_FILES or depth >= 5:
        return [module]

    lines = [l.strip() for l in module.file_tree_section.splitlines() if l.strip()]
    subdir_files: dict[str, list[str]] = {}
    root_files: list[str] = []

    prefix_base = module.prefix
    for path in lines:
        relative = path[len(prefix_base):] if path.startswith(prefix_base) else path
        parts = relative.split("/")
        if len(parts) >= 2:
            subdir_files.setdefault(parts[0], []).append(path)
        else:
            root_files.append(path)

    if not subdir_files:
        return [module]

    result: list[ModuleInfo] = []
    for subdir, files in sorted(subdir_files.items()):
        if len(files) < 100:
            root_files.extend(files)
            continue
        sub_name = f"{module.name}_{subdir}"
        sub_prefix = module.prefix + subdir + "/"
        sub_module = ModuleInfo(
            name=sub_name, prefix=sub_prefix,
            file_count=len(files), file_tree_section="\n".join(files),
        )
        result.extend(_split_large_module(sub_module, depth + 1))

    if root_files and len(root_files) >= 100:
        core_name = f"{module.name}_core"
        core_module = ModuleInfo(
            name=core_name, prefix=module.prefix,
            file_count=len(root_files), file_tree_section="\n".join(root_files),
        )
        result.append(core_module)

    if len(result) < 2:
        return [module]
    return result


def _detect_modules(file_tree: str) -> list[ModuleInfo]:
    lines = [line.strip() for line in file_tree.splitlines() if line.strip()]
    if len(lines) < MODULE_DETECTION_MIN_FILES:
        return []

    # 1. monorepo package directory 감지 (packages/, modules/, apps/ 등)
    prefix_groups: dict[str, list[str]] = {}
    for path in lines:
        parts = path.split("/")
        if len(parts) >= 2 and parts[0] in MODULE_PACKAGE_DIRS:
            key = f"{parts[0]}/{parts[1]}"
        else:
            key = parts[0]
        prefix_groups.setdefault(key, []).append(path)

    # 2. 각 모듈의 파일 개수 확인, 100개 이상만 유효한 모듈로 간주
    modules: list[ModuleInfo] = []
    for prefix, files in sorted(prefix_groups.items()):
        if len(files) >= 100:
            section = "\n".join(files)
            name = prefix.replace("/", "-")
            modules.append(ModuleInfo(name=name, prefix=prefix + "/",
                                      file_count=len(files), file_tree_section=section))

    # 2b. 큰 모듈은 재귀적으로 하위 디렉토리 기준으로 분할
    split_modules: list[ModuleInfo] = []
    for mod in modules:
        split_modules.extend(_split_large_module(mod))
    modules = split_modules

    # 3. "기타(etc)" 모듈: 모듈에 속하지 않은 파일들
    module_prefixes = {m.prefix.rstrip("/") for m in modules}
    etc_files = [p for p in lines
                 if not any(p.startswith(pref + "/") or p == pref for pref in module_prefixes)
                 and not any(p.startswith(d + "/") for d in MODULE_PACKAGE_DIRS
                             if any(p.startswith(f"{d}/") for f in prefix_groups))]
    if etc_files and len(etc_files) >= 100:
        modules.append(ModuleInfo(name="etc", prefix="",
                                  file_count=len(etc_files), file_tree_section="\n".join(etc_files)))

    if modules:
        total = sum(m.file_count for m in modules)
        log_event("generate.module.detected",
                  module_count=len(modules),
                  total_files=total,
                  modules=[{"name": m.name, "files": m.file_count} for m in modules])

    return modules


async def _generate_single_graph(parsed, audit, model, explanation, file_tree,
                                  full_file_tree, openai_service, timer, request, send,
                                  actual_usages, has_complete_measured_usage):
    file_tree_lookup = build_file_tree_lookup(full_file_tree)
    valid_graph = None
    validation_feedback = None
    previous_graph = None
    for attempt in range(1, MAX_GRAPH_ATTEMPTS + 1):
        await _ensure_client_connected(request)
        audit = _timeline(audit, "graph" if attempt == 1 else "graph_retry",
                          "Planning repository graph..."
                          if attempt == 1
                          else f"Retrying graph planning ({attempt}/{MAX_GRAPH_ATTEMPTS})...")
        graph, raw_output, usage = await openai_service.generate_structured_output(
            model=model, system_prompt=SYSTEM_GRAPH_PROMPT,
            data={"explanation": explanation, "file_tree": file_tree,
                  "repo_owner": parsed.username, "repo_name": parsed.repo,
                  "previous_graph": previous_graph,
                  "validation_feedback": validation_feedback},
            text_format=DiagramGraph, reasoning_effort="low",
            max_output_tokens=GRAPH_MAX_OUTPUT_TOKENS)
        if usage is not None:
            actual_usages.append(usage)
            audit = _append_stage_usage(audit, {
                "stage": "graph_attempt", "attempt": attempt, "model": model,
                "costSummary": create_cost_summary(
                    kind="actual", model=model, usage=usage, approximate=False),
                "createdAt": _now_iso()})
        if graph is None:
            validation_feedback = None
            previous_graph = raw_output
            continue
        issues = validate_diagram_graph(graph, file_tree_lookup)
        feedback = None if not issues else format_graph_validation_feedback(issues)
        audit["graphAttempts"] = [*audit.get("graphAttempts", []), {
            "attempt": attempt,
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
            continue
        valid_graph = graph
        audit["graph"] = _graph_payload(graph)
        audit["techStacks"] = graph.techStacks
        audit["updatedAt"] = _now_iso()
        break
    return valid_graph


async def _generate_module_graphs(parsed, audit, model, explanation, modules,
                                    github_data, openai_service, timer, request, send,
                                    actual_usages, has_complete_measured_usage):

    async def _process_one_module(mod):
        log_event("generate.module.graph_started",
                  **_repo_log_fields(parsed, audit),
                  module_name=mod.name, file_count=mod.file_count)
        valid_graph = await _generate_single_graph(
            parsed, audit, model, explanation,
            file_tree=_condense_file_tree(mod.file_tree_section),
            full_file_tree=github_data.file_tree,
            openai_service=openai_service, timer=timer,
            request=request, send=send,
            actual_usages=actual_usages,
            has_complete_measured_usage=has_complete_measured_usage)
        if valid_graph is None:
            log_event("generate.module.graph_failed",
                      **_repo_log_fields(parsed, audit),
                      module_name=mod.name)
            return None
        prefix = mod.name.replace("-", "_") + "_"
        for n in valid_graph.nodes:
            n.id = prefix + n.id
        for e in valid_graph.edges:
            e.from_ = prefix + e.from_
            e.to = prefix + e.to
        for g in valid_graph.groups:
            g.id = prefix + g.id
        return {
            "nodes": valid_graph.nodes,
            "edges": valid_graph.edges,
            "groups": valid_graph.groups,
            "techStacks": valid_graph.techStacks,
            "module_name": mod.name,
        }

    results = await asyncio.gather(*[_process_one_module(mod) for mod in modules])
    valid_results = [r for r in results if r is not None]

    if not valid_results:
        return None

    all_nodes = []
    all_edges = []
    all_groups = []
    all_tech_stacks = set()
    for r in valid_results:
        all_nodes.extend(r["nodes"])
        all_edges.extend(r["edges"])
        all_groups.extend(r["groups"])
        all_tech_stacks.update(r["techStacks"])

    merged = DiagramGraph(nodes=all_nodes[:34], edges=all_edges[:48],
                          groups=all_groups[:10],
                          techStacks=list(all_tech_stacks)[:24])
    log_event("generate.module.graphs_merged",
              **_repo_log_fields(parsed, audit),
              total_nodes=len(merged.nodes),
              total_edges=len(merged.edges),
              total_groups=len(merged.groups),
              tech_stack_count=len(merged.techStacks))
    audit["graph"] = _graph_payload(merged)
    audit["techStacks"] = merged.techStacks
    audit["updatedAt"] = _now_iso()
    return merged


async def _ensure_client_connected(request: Request) -> None:
    if await request.is_disconnected():
        raise _ClientDisconnectedError()


def _extract_tagged_section(text: str, tag: str) -> str:
    start_tag = f"<{tag}>"
    end_tag = f"</{tag}>"
    start_index = text.find(start_tag)
    end_index = text.find(end_tag)
    if start_index == -1 or end_index == -1:
        return text.strip()
    return text[start_index + len(start_tag) : end_index].strip()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _repo_log_fields(parsed: GenerateRequest, audit: dict[str, Any] | None = None) -> dict[str, Any]:
    fields = {
        "username": parsed.username,
        "repo": parsed.repo,
        "commit_sha": parsed.commit_sha,
        "owner_repo": parsed.owner_repo,
        "generation_run_id": parsed.generation_run_id,
    }
    if audit is not None:
        fields["session_id"] = audit.get("sessionId")
    return fields


def _is_openai_quota_exhausted_error(message: str) -> bool:
    normalized = message.strip().lower()
    if not normalized:
        return False

    return "insufficient_quota" in normalized or (
        "exceeded your current quota" in normalized and "billing" in normalized
    )


def _normalize_generation_error(
    *,
    message: str,
) -> tuple[str, str]:
    if _is_openai_quota_exhausted_error(message):
        return (
            DEFAULT_OPENAI_KEY_QUOTA_EXHAUSTED_ERROR,
            "DEFAULT_OPENAI_KEY_QUOTA_EXHAUSTED",
        )

    return GENERIC_GENERATION_ERROR_MESSAGE, "STREAM_FAILED"


def _create_session_audit(*, session_id: str, model: str) -> dict[str, Any]:
    created_at = _now_iso()
    return {
        "sessionId": session_id,
        "status": "running",
        "stage": "started",
        "model": model,
        "stageUsages": [],
        "graph": None,
        "graphAttempts": [],
        "timeline": [{"stage": "started", "createdAt": created_at}],
        "createdAt": created_at,
        "updatedAt": created_at,
    }


def _timeline(audit: dict[str, Any], stage: str, message: str | None = None) -> dict[str, Any]:
    created_at = _now_iso()
    next_audit = dict(audit)
    next_audit["stage"] = stage
    next_audit["updatedAt"] = created_at
    next_audit["timeline"] = [*audit.get("timeline", []), {"stage": stage, "message": message, "createdAt": created_at}]
    return next_audit


def _set_failure(audit: dict[str, Any], *, failure_stage: str, validation_error: str | None = None, compiler_error: str | None = None) -> dict[str, Any]:
    next_audit = dict(audit)
    next_audit["status"] = "failed"
    next_audit["failureStage"] = failure_stage
    next_audit["validationError"] = validation_error
    next_audit["compilerError"] = compiler_error
    next_audit["updatedAt"] = _now_iso()
    return next_audit


def _set_success(audit: dict[str, Any]) -> dict[str, Any]:
    next_audit = dict(audit)
    next_audit["status"] = "succeeded"
    next_audit["updatedAt"] = _now_iso()
    return next_audit


def _set_estimated_cost(audit: dict[str, Any], cost_summary: dict[str, Any]) -> dict[str, Any]:
    next_audit = dict(audit)
    next_audit["estimatedCost"] = cost_summary
    next_audit["updatedAt"] = _now_iso()
    return next_audit


def _set_final_cost(audit: dict[str, Any], cost_summary: dict[str, Any]) -> dict[str, Any]:
    next_audit = dict(audit)
    next_audit["finalCost"] = cost_summary
    next_audit["updatedAt"] = _now_iso()
    return next_audit


def _append_stage_usage(audit: dict[str, Any], stage_usage: dict[str, Any]) -> dict[str, Any]:
    next_audit = dict(audit)
    next_audit["stageUsages"] = [*audit.get("stageUsages", []), stage_usage]
    next_audit["updatedAt"] = _now_iso()
    return next_audit


def _graph_payload(graph: DiagramGraph) -> dict[str, Any]:
    return graph.model_dump(by_alias=True, exclude={"techStacks"})


def _ingest_payload(payload: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in payload.items() if key != "techStacks"}


async def get_generation_cost(request: Request, parsed_request: GenerateRequest | None = None):
    timer = Timer()
    parsed: GenerateRequest | None = None
    try:
        if parsed_request is None:
            payload = await request.json()
            parsed, error = _parse_request_payload(payload)
            if not parsed:
                return JSONResponse({"ok": False, "error": error, "error_code": "VALIDATION_ERROR"})
        else:
            parsed = parsed_request

        model = get_model()
        github_data = await asyncio.to_thread(
            _get_github_data,
            parsed.username,
            parsed.repo,
            parsed.commit_sha,
            parsed.github_pat,
        )
        estimate = await estimate_generation_cost(
            model=model,
            file_tree=github_data.file_tree,
            readme=github_data.readme,
            username=parsed.username,
            repo=parsed.repo,
            generation_run_id=parsed.generation_run_id,
        )
        pricing = estimate["pricing"]

        response_payload = {
            "ok": True,
            "cost": estimate["cost_summary"]["display"],
            "cost_summary": estimate["cost_summary"],
            "model": model,
            "pricing_model": estimate["pricing_model"],
            "estimated_input_tokens": estimate["estimated_input_tokens"],
            "estimated_output_tokens": estimate["estimated_output_tokens"],
            "pricing": {
                "input_per_million_usd": pricing.input_per_million_usd,
                "output_per_million_usd": pricing.output_per_million_usd,
            },
        }
        log_event(
            "generate.cost.success",
            **_repo_log_fields(parsed),
            elapsed_ms=timer.elapsed_ms(),
            model=model,
        )
        return JSONResponse(response_payload)
    except PrivateRepositoryUnsupportedError:
        log_event("generate.cost.private_repo_blocked", **(_repo_log_fields(parsed) if parsed else {}), elapsed_ms=timer.elapsed_ms())
        return JSONResponse(
            {
                "ok": False,
                "error": PRIVATE_REPOSITORY_UNSUPPORTED_MESSAGE,
                "error_code": "PRIVATE_REPOSITORY_UNSUPPORTED",
            },
            status_code=400,
        )
    except Exception as exc:
        log_event("generate.cost.failed", **(_repo_log_fields(parsed) if parsed else {}), elapsed_ms=timer.elapsed_ms(), error_type=_safe_error_type(exc))
        return JSONResponse(
            {
                "ok": False,
                "error": GENERIC_COST_ESTIMATION_ERROR_MESSAGE,
                "error_code": "COST_ESTIMATION_FAILED",
            }
        )


async def generate_stream(request: Request, parsed_request: GenerateRequest | None = None):
    if parsed_request is None:
        try:
            payload = await request.json()
        except Exception:
            return JSONResponse(
                {"ok": False, "error": "Invalid request payload.", "error_code": "VALIDATION_ERROR"},
                status_code=400,
            )

        parsed, error = _parse_request_payload(payload)
        if not parsed:
            return JSONResponse(
                {"ok": False, "error": error, "error_code": "VALIDATION_ERROR"},
                status_code=400,
            )
    else:
        parsed = parsed_request

    async def event_generator():
        timer = Timer()
        model = get_model()
        audit = _create_session_audit(session_id=str(uuid4()), model=model)
        log_event(
            "generate.stream.started",
            **_repo_log_fields(parsed, audit),
            elapsed_ms=timer.elapsed_ms(),
            model=model,
        )
        actual_usages = []
        has_complete_measured_usage = True
        storage_visibility = "public"

        async def persist_terminal_audit(next_audit: dict[str, Any] | None = None) -> None:
            if not diagram_state_repository.is_configured():
                return
            try:
                await asyncio.to_thread(
                    diagram_state_repository.persist_terminal_session_audit,
                    username=parsed.username,
                    repo=parsed.repo,
                    commit_sha=parsed.commit_sha,
                    audit=next_audit or audit,
                    visibility=storage_visibility,
                    github_pat=parsed.github_pat,
                )
            except Exception as exc:
                log_event(
                    "generate.persistence.audit_failed",
                    **_repo_log_fields(parsed, audit),
                    error_type=_safe_error_type(exc),
                )

        async def persist_successful_state(
            *,
            explanation: str,
            graph: dict[str, Any],
            tech_stacks: list[str],
            diagram: str,
            stargazer_count: int | None,
        ) -> dict[str, Any]:
            if not diagram_state_repository.artifact_storage_is_configured():
                return {
                    "ok": False,
                    "status": "skipped",
                    "error": "S3 artifact storage is not configured.",
                }
            try:
                bucket, key = await asyncio.to_thread(
                    diagram_state_repository.save_successful_diagram_state,
                    username=parsed.username,
                    repo=parsed.repo,
                    commit_sha=parsed.commit_sha,
                    explanation=explanation,
                    graph=graph,
                    tech_stacks=tech_stacks,
                    diagram=diagram,
                    audit=audit,
                    stargazer_count=stargazer_count,
                    visibility=storage_visibility,
                    github_pat=parsed.github_pat,
                )
                return {
                    "ok": True,
                    "status": "success",
                    "bucket": bucket,
                    "key": key,
                }
            except Exception as exc:
                log_event(
                    "generate.persistence.success_state_failed",
                    **_repo_log_fields(parsed, audit),
                    error_type=_safe_error_type(exc),
                )
                return {
                    "ok": False,
                    "status": "failed",
                    "error": GENERIC_GENERATION_ERROR_MESSAGE,
                }

        async def post_successful_state(payload: dict[str, Any]) -> dict[str, Any]:
            try:
                result = await asyncio.to_thread(post_generated_diagram_json, payload)
                if result.get("ok"):
                    log_event(
                        "generate.ingest.success",
                        **_repo_log_fields(parsed, audit),
                    )
                elif result.get("status") == "skipped":
                    log_event(
                        "generate.ingest.skipped",
                        **_repo_log_fields(parsed, audit),
                        error=result.get("error"),
                    )
                else:
                    log_event(
                        "generate.ingest.failed",
                        **_repo_log_fields(parsed, audit),
                        error=result.get("error"),
                        status_code=result.get("status_code"),
                    )
                return result
            except Exception as exc:
                log_event(
                    "generate.ingest.failed",
                    **_repo_log_fields(parsed, audit),
                    error_type=_safe_error_type(exc),
                )
                return {
                    "ok": False,
                    "status": "failed",
                    "error": GENERIC_GENERATION_ERROR_MESSAGE,
                }

        def send(payload: dict[str, Any]) -> str:
            return _sse_message(_stream_event_payload(payload))

        try:
            await _ensure_client_connected(request)
            log_event(
                "generate.github.fetch_started",
                **_repo_log_fields(parsed, audit),
                elapsed_ms=timer.elapsed_ms(),
            )
            github_data = await asyncio.to_thread(
                _get_github_data,
                parsed.username,
                parsed.repo,
                parsed.commit_sha,
                parsed.github_pat,
            )
            log_event(
                "generate.github.fetch_succeeded",
                **_repo_log_fields(parsed, audit),
                default_branch=github_data.default_branch,
                file_tree_chars=_safe_len(github_data.file_tree),
                readme_chars=_safe_len(github_data.readme),
                stargazer_count=github_data.stargazer_count,
                elapsed_ms=timer.elapsed_ms(),
            )
            condensed_file_tree = _condense_file_tree(github_data.file_tree)
            # 저장소 파일 수가 200개 미만이면 모듈 분할 없이 단일 그래프 생성
            tree_lines = [l.strip() for l in github_data.file_tree.splitlines() if l.strip()]
            if len(tree_lines) < 200:
                modules = []
            else:
                modules = _detect_modules(github_data.file_tree)
            if modules:
                log_event(
                    "generate.module.detected",
                    **_repo_log_fields(parsed, audit),
                    module_count=len(modules),
                    file_count=sum(m.file_count for m in modules),
                    module_names=[m.name for m in modules],
                    module_file_counts=[m.file_count for m in modules],
                )
            storage_visibility = "public"
            estimate = await estimate_generation_cost(
                model=model,
                file_tree=github_data.file_tree,
                readme=github_data.readme,
                username=parsed.username,
                repo=parsed.repo,
                generation_run_id=parsed.generation_run_id,
            )
            token_count = estimate["explanation_input_tokens"]
            log_event(
                "generate.cost.estimated",
                **_repo_log_fields(parsed, audit),
                estimated_input_tokens=token_count,
                estimated_output_tokens=estimate.get("estimated_output_tokens"),
                pricing_model=estimate.get("pricing_model"),
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )

            audit = _append_stage_usage(
                _set_estimated_cost(audit, estimate["cost_summary"]),
                {
                    "stage": "estimate",
                    "model": model,
                    "costSummary": estimate["cost_summary"],
                    "createdAt": _now_iso(),
                },
            )

            await _ensure_client_connected(request)
            if token_count > HARD_GENERATION_INPUT_TOKEN_LIMIT:
                error_message = "Repository is too large (>195k tokens) for analysis. Try a smaller repo."
                audit = _set_failure(audit, failure_stage="started", validation_error=error_message)
                await persist_terminal_audit()
                log_event(
                    "generate.stream.failed",
                    **_repo_log_fields(parsed, audit),
                    error_code="TOKEN_LIMIT_EXCEEDED",
                    failure_stage="started",
                    validation_error=error_message,
                    reason="Generation stopped before model call because estimated input tokens exceeded the configured hard limit.",
                    elapsed_ms=timer.elapsed_ms(),
                    model=model,
                )
                yield send(
                    {
                        "status": "error",
                        "session_id": audit["sessionId"],
                        "error": error_message,
                        "error_code": "TOKEN_LIMIT_EXCEEDED",
                        "validation_error": error_message,
                        "failure_stage": "started",
                        "cost_summary": audit.get("finalCost") or audit.get("estimatedCost"),
                        "latest_session_audit": audit,
                    }
                )
                return

            audit = _timeline(audit, "explanation_sent", f"Sending explanation request to {model}...")
            await asyncio.sleep(0.08)
            await _ensure_client_connected(request)

            audit = _timeline(audit, "explanation", "Analyzing repository structure...")
            log_event(
                "generate.explanation.started",
                **_repo_log_fields(parsed, audit),
                input_tokens=token_count,
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )

            explanation_response = ""
            explanation_stream, explanation_usage_future = await openai_service.stream_completion(
                model=model,
                system_prompt=SYSTEM_FIRST_PROMPT,
                data={"file_tree": condensed_file_tree, "readme": github_data.readme},
                reasoning_effort="medium",
                max_output_tokens=EXPLANATION_MAX_OUTPUT_TOKENS,
            )
            async for chunk in explanation_stream:
                await _ensure_client_connected(request)
                explanation_response += chunk
            explanation_usage = None
            try:
                explanation_usage = await explanation_usage_future
            except Exception:
                has_complete_measured_usage = False
            if explanation_usage is not None:
                actual_usages.append(explanation_usage)
                audit = _append_stage_usage(
                    audit,
                    {
                        "stage": "explanation",
                        "model": model,
                        "costSummary": create_cost_summary(
                            kind="actual",
                            model=model,
                            usage=explanation_usage,
                            approximate=False,
                        ),
                        "createdAt": _now_iso(),
                    },
                )
            else:
                has_complete_measured_usage = False

            explanation = _extract_tagged_section(explanation_response, "explanation")
            if not explanation.strip():
                raise ValueError("OpenAI explanation generation returned no usable output.")
            log_event(
                "generate.explanation.succeeded",
                **_repo_log_fields(parsed, audit),
                response_chars=_safe_len(explanation_response),
                explanation_chars=_safe_len(explanation),
                usage_available=explanation_usage is not None,
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )
            audit["explanation"] = explanation
            audit["updatedAt"] = _now_iso()
            yield send(
                {
                    "status": "explanation",
                    "session_id": audit["sessionId"],
                    "explanation": explanation,
                }
            )

            # ── Modular graph generation ──
            if modules:
                valid_graph = await _generate_module_graphs(
                    parsed=parsed, audit=audit, model=model,
                    explanation=explanation, modules=modules,
                    github_data=github_data,
                    openai_service=openai_service,
                    timer=timer, request=request, send=send,
                    actual_usages=actual_usages,
                    has_complete_measured_usage=has_complete_measured_usage,
                )
            else:
                valid_graph = await _generate_single_graph(
                    parsed=parsed, audit=audit, model=model,
                    explanation=explanation,
                    file_tree=condensed_file_tree,
                    full_file_tree=github_data.file_tree,
                    openai_service=openai_service,
                    timer=timer, request=request, send=send,
                    actual_usages=actual_usages,
                    has_complete_measured_usage=has_complete_measured_usage,
                )

            if valid_graph is None:
                error_message = GENERIC_GRAPH_VALIDATION_ERROR_MESSAGE
                audit = _set_failure(audit, failure_stage="graph_validating", validation_error=error_message)
                await persist_terminal_audit()
                log_event(
                    "generate.stream.failed",
                    **_repo_log_fields(parsed, audit),
                    error_code="GRAPH_VALIDATION_FAILED",
                    failure_stage="graph_validating",
                    validation_error=error_message,
                    reason="Generation stopped because all graph validation attempts failed.",
                    elapsed_ms=timer.elapsed_ms(),
                    model=model,
                )
                yield send(
                    {
                        "status": "error",
                        "session_id": audit["sessionId"],
                        "error": "Graph generation remained invalid after retry attempts. Please retry generation.",
                        "error_code": "GRAPH_VALIDATION_FAILED",
                        "validation_error": error_message,
                        "failure_stage": "graph_validating",
                        "cost_summary": audit.get("finalCost") or audit.get("estimatedCost"),
                        "latest_session_audit": audit,
                    }
                )
                return

            audit = _timeline(audit, "diagram_compiling", "Compiling Mermaid diagram...")
            final_graph_payload = _graph_payload(valid_graph)
            yield send(
                {
                    "status": "tech_stack",
                    "session_id": audit["sessionId"],
                    "graph": final_graph_payload,
                    "tech_stacks": valid_graph.techStacks,
                    "graph_attempts": audit["graphAttempts"],
                }
            )

            await _ensure_client_connected(request)
            log_event(
                "generate.diagram.compile_started",
                **_repo_log_fields(parsed, audit),
                node_count=len(valid_graph.nodes),
                edge_count=len(valid_graph.edges),
                tech_stack_count=len(valid_graph.techStacks),
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )
            diagram = compile_diagram_graph(
                valid_graph,
                parsed.username,
                parsed.repo,
                parsed.commit_sha,
            )
            audit["compiledDiagram"] = diagram
            audit["updatedAt"] = _now_iso()

            validation_result = await asyncio.to_thread(validate_mermaid_syntax, diagram)
            if not validation_result.valid:
                compiler_error = validation_result.message or GENERIC_COMPILER_VALIDATION_ERROR_MESSAGE
                audit = _set_failure(
                    audit,
                    failure_stage="diagram_compiling",
                    compiler_error=GENERIC_COMPILER_VALIDATION_ERROR_MESSAGE,
                )
                await persist_terminal_audit()
                log_event(
                    "generate.stream.failed",
                    **_repo_log_fields(parsed, audit),
                    error_code="COMPILER_VALIDATION_FAILED",
                    failure_stage="diagram_compiling",
                    validation_error_chars=_safe_len(compiler_error),
                    validation_error_hash=_safe_hash(compiler_error),
                    reason="Generation stopped because compiled Mermaid syntax validation failed.",
                    elapsed_ms=timer.elapsed_ms(),
                    model=model,
                )
                yield send(
                    {
                        "status": "error",
                        "session_id": audit["sessionId"],
                        "error": GENERIC_COMPILER_VALIDATION_ERROR_MESSAGE,
                        "error_code": "COMPILER_VALIDATION_FAILED",
                        "validation_error": GENERIC_COMPILER_VALIDATION_ERROR_MESSAGE,
                        "failure_stage": "diagram_compiling",
                        "cost_summary": audit.get("finalCost") or audit.get("estimatedCost"),
                        "latest_session_audit": audit,
                    }
                )
                return
            log_event(
                "generate.diagram.compile_succeeded",
                **_repo_log_fields(parsed, audit),
                diagram_chars=_safe_len(diagram),
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )
            yield send(
                {
                    "status": "diagram",
                    "session_id": audit["sessionId"],
                    "diagram": diagram,
                    "graph": final_graph_payload,
                    "tech_stacks": valid_graph.techStacks,
                }
            )

            final_cost = (
                create_cost_summary(
                    kind="actual",
                    model=model,
                    usage=sum_generation_usage(*actual_usages),
                    approximate=False,
                )
                if has_complete_measured_usage
                else {
                    **estimate["cost_summary"],
                    "kind": "actual",
                    "note": "Some stage usage was unavailable, so the final cost remains approximate.",
                }
            )
            audit = _set_final_cost(audit, final_cost)
            audit = _set_success(_timeline(audit, "complete", "Diagram generation complete."))
            await _ensure_client_connected(request)
            successful_state_payload = diagram_state_repository.build_successful_diagram_state_payload(
                username=parsed.username,
                repo=parsed.repo,
                commit_sha=parsed.commit_sha,
                explanation=explanation,
                graph=final_graph_payload,
                tech_stacks=valid_graph.techStacks,
                diagram=diagram,
                audit=audit,
                stargazer_count=getattr(github_data, "stargazer_count", None),
                visibility=storage_visibility,
            )

            # 대표 파일 내용 읽어서 ingest payload에 추가
            file_contents = []
            if valid_graph.nodes:
                github_service = GitHubService(parsed.github_pat)
                ref = github_data.default_branch if hasattr(github_data, 'default_branch') else parsed.commit_sha
                for node in valid_graph.nodes:
                    if node.representativeFiles:
                        for file_path in node.representativeFiles:
                            content = await asyncio.to_thread(
                                github_service.get_file_content,
                                parsed.username, parsed.repo, file_path, ref
                            )
                            if content:
                                file_contents.append({
                                    "path": file_path,
                                    "content": content,
                                    "label": node.label,
                                })
            if file_contents:
                successful_state_payload["file_contents"] = file_contents
                log_event(
                    "generate.representative_files_loaded",
                    **_repo_log_fields(parsed, audit),
                    file_count=len(file_contents),
                )
            log_event(
                "generate.persistence.started",
                **_repo_log_fields(parsed, audit),
                diagram_chars=_safe_len(diagram),
                explanation_chars=_safe_len(explanation),
                tech_stack_count=len(valid_graph.techStacks),
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )
            storage_result = await persist_successful_state(
                explanation=explanation,
                graph=final_graph_payload,
                tech_stacks=valid_graph.techStacks,
                diagram=diagram,
                stargazer_count=getattr(github_data, "stargazer_count", None),
            )
            ingest_result = await post_successful_state(_ingest_payload(successful_state_payload))
            log_event(
                "generate.stream.completed",
                **_repo_log_fields(parsed, audit),
                storage_status=storage_result.get("status"),
                ingest_status=ingest_result.get("status"),
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )

            yield send(
                {
                    "status": "complete",
                    "session_id": audit["sessionId"],
                    "cost_summary": audit.get("finalCost") or audit.get("estimatedCost"),
                    "diagram": diagram,
                    "explanation": explanation,
                    "graph": final_graph_payload,
                    "tech_stacks": valid_graph.techStacks,
                    "graph_attempts": audit["graphAttempts"],
                    "latest_session_audit": audit,
                    "generated_at": audit["updatedAt"],
                    "ingest_result": ingest_result,
                    "storage_result": storage_result,
                }
            )
        except _ClientDisconnectedError:
            pass
        except PrivateRepositoryUnsupportedError:
            audit = _set_failure(
                audit,
                failure_stage=audit.get("stage", "started"),
                validation_error=PRIVATE_REPOSITORY_UNSUPPORTED_MESSAGE,
            )
            log_event(
                "generate.stream.failed",
                **_repo_log_fields(parsed, audit),
                error_code="PRIVATE_REPOSITORY_UNSUPPORTED",
                failure_stage=audit.get("failureStage"),
                validation_error=PRIVATE_REPOSITORY_UNSUPPORTED_MESSAGE,
                reason="Generation stopped because private repositories are not supported.",
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )
            yield send(
                {
                    "status": "error",
                    "session_id": audit["sessionId"],
                    "error": PRIVATE_REPOSITORY_UNSUPPORTED_MESSAGE,
                    "error_code": "PRIVATE_REPOSITORY_UNSUPPORTED",
                    "validation_error": PRIVATE_REPOSITORY_UNSUPPORTED_MESSAGE,
                    "failure_stage": audit.get("failureStage"),
                    "cost_summary": audit.get("finalCost") or audit.get("estimatedCost"),
                    "latest_session_audit": audit,
                }
            )
        except Exception as exc:
            has_complete_measured_usage = False
            error_message, error_code = _normalize_generation_error(
                message="",
            )
            audit = _set_failure(audit, failure_stage=audit.get("stage", "started"), validation_error=error_message)
            try:
                await persist_terminal_audit()
            except Exception:
                pass
            log_event(
                "generate.stream.failed",
                **_repo_log_fields(parsed, audit),
                error_code=error_code,
                failure_stage=audit.get("failureStage"),
                error_type=_safe_error_type(exc),
                error_message=str(exc)[:500],
                validation_error=error_message,
                reason="Generation stopped because an exception was raised in the current generation stage.",
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )
            yield send(
                {
                    "status": "error",
                    "session_id": audit["sessionId"],
                    "error": error_message,
                    "error_code": error_code,
                    "validation_error": error_message,
                    "failure_stage": audit.get("failureStage"),
                    "cost_summary": audit.get("finalCost") or audit.get("estimatedCost"),
                    "latest_session_audit": audit,
                }
            )
        finally:
            log_event(
                "generate.stream.finished",
                **_repo_log_fields(parsed, audit),
                elapsed_ms=timer.elapsed_ms(),
                model=model,
            )

    return StreamingResponse(_with_heartbeat(event_generator()), media_type="text/event-stream")
