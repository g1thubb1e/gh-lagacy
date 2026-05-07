import asyncio
import json
from types import SimpleNamespace

from fastapi.testclient import TestClient

from app.main import app
from app.generate import generate_service as generate
from app.mermaid.mermaid_dto import MermaidValidationResult
from app.pricing.pricing_dto import GenerationTokenUsage

client = TestClient(app)


def parse_sse_payloads(response_text: str) -> list[dict]:
    payloads = []
    for block in response_text.split("\n\n"):
        if not block.startswith("data: "):
            continue
        payloads.append(json.loads(block[6:]))
    return payloads


def test_healthz_ok():
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json() == {"ok": True, "status": "ok"}


def test_generate_cost_success(monkeypatch):
    monkeypatch.setattr(
        generate,
        "_get_github_data",
        lambda username, repo, github_pat=None: SimpleNamespace(
            default_branch="main",
            file_tree="src/main.py",
            readme="# readme",
        ),
    )
    monkeypatch.setattr(generate, "get_model", lambda: "gpt-5.4-mini")

    async def unexpected_count_input_tokens(**kwargs):
        raise AssertionError("default-key cost estimates should use the conservative local fallback")

    monkeypatch.setattr(generate.openai_service, "count_input_tokens", unexpected_count_input_tokens)

    response = client.post(
        "/generate/cost",
        json={"username": "acme", "repo": "demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["ok"] is True
    assert data["model"] == "gpt-5.4-mini"
    assert data["pricing_model"] == "gpt-5.4-mini"
    assert data["cost_summary"]["kind"] == "estimate"
    assert data["cost"] == data["cost_summary"]["display"]


def test_generate_cost_uses_exact_count_when_user_api_key_is_provided(monkeypatch):
    monkeypatch.setattr(
        generate,
        "_get_github_data",
        lambda username, repo, github_pat=None: SimpleNamespace(
            default_branch="main",
            file_tree="src/main.py",
            readme="# readme",
        ),
    )
    monkeypatch.setattr(generate, "get_model", lambda: "gpt-5.4-mini")

    async def fake_count_input_tokens(
        *,
        model,
        system_prompt,
        data,
        api_key=None,
        reasoning_effort=None,
    ):
        assert api_key == "sk-user"
        return 100

    monkeypatch.setattr(generate.openai_service, "count_input_tokens", fake_count_input_tokens)

    response = client.post(
        "/generate/cost",
        json={
            "username": "acme",
            "repo": "demo",
            "api_key": "sk-user",
            "github_pat": "github_pat_test",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["ok"] is True
    assert data["pricing_model"] == "gpt-5.4-mini"


def test_generate_cost_rejects_private_repository(monkeypatch):
    def private_repo(*args, **kwargs):
        raise generate.PrivateRepositoryUnsupportedError("Private repositories are not supported.")

    monkeypatch.setattr(generate, "_get_github_data", private_repo)

    response = client.post(
        "/generate/cost",
        json={"username": "acme", "repo": "private-demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 400
    data = response.json()
    assert data == {
        "ok": False,
        "error": "Private repositories are not supported. Please use a public repository.",
        "error_code": "PRIVATE_REPOSITORY_UNSUPPORTED",
    }


def test_generate_stream_retries_invalid_graph_once(monkeypatch):
    monkeypatch.setattr(
        generate,
        "_get_github_data",
        lambda username, repo, github_pat=None: SimpleNamespace(
            default_branch="main",
            file_tree="src/main.py",
            readme="# readme",
        ),
    )
    monkeypatch.setattr(generate, "get_model", lambda: "gpt-5.4-mini")
    monkeypatch.setattr(
        generate.diagram_state_repository,
        "persist_terminal_session_audit",
        lambda **kwargs: None,
    )
    monkeypatch.setattr(
        generate.diagram_state_repository,
        "save_successful_diagram_state",
        lambda **kwargs: None,
    )

    async def fake_estimate_generation_cost(**kwargs):
        return {
            "cost_summary": {"kind": "estimate", "display": "$0.01 USD"},
            "pricing": SimpleNamespace(input_per_million_usd=0.75, output_per_million_usd=4.5),
            "pricing_model": "gpt-5.4-mini",
            "estimated_input_tokens": 1000,
            "estimated_output_tokens": 18_000,
            "explanation_input_tokens": 1000,
            "graph_static_input_tokens": 200,
        }

    async def fake_stream_completion(
        *,
        model,
        system_prompt,
        data,
        api_key=None,
        reasoning_effort=None,
        max_output_tokens=None,
    ):
        assert "explain its architecture clearly" in system_prompt

        async def generator():
            yield "<explanation>Repo explanation</explanation>"

        future = asyncio.get_running_loop().create_future()
        future.set_result(
            GenerationTokenUsage(input_tokens=100, output_tokens=50, total_tokens=150)
        )
        return generator(), future

    graph_outputs = iter(
        [
            (
                generate.DiagramGraph.model_validate(
                    {
                        "groups": [],
                        "nodes": [{
                            "id": "api",
                            "label": "API",
                            "type": "service",
                            "description": None,
                            "groupId": None,
                            "path": "missing.py",
                            "shape": None,
                        }],
                        "edges": [],
                        "techStacks": ["Python"],
                    }
                ),
                '{"groups":[],"nodes":[{"id":"api","label":"API","type":"service","path":"missing.py"}],"edges":[]}',
                GenerationTokenUsage(input_tokens=60, output_tokens=30, total_tokens=90),
            ),
            (
                generate.DiagramGraph.model_validate(
                    {
                        "groups": [],
                        "nodes": [{
                            "id": "api",
                            "label": "API",
                            "type": "service",
                            "description": None,
                            "groupId": None,
                            "path": "src/main.py",
                            "shape": None,
                        }],
                        "edges": [],
                        "techStacks": ["Python", "FastAPI"],
                    }
                ),
                '{"groups":[],"nodes":[{"id":"api","label":"API","type":"service","path":"src/main.py"}],"edges":[]}',
                GenerationTokenUsage(input_tokens=70, output_tokens=35, total_tokens=105),
            ),
        ]
    )

    async def fake_generate_structured_output(**kwargs):
        return next(graph_outputs)

    monkeypatch.setattr(generate, "estimate_generation_cost", fake_estimate_generation_cost)
    monkeypatch.setattr(generate.openai_service, "stream_completion", fake_stream_completion)
    monkeypatch.setattr(generate.openai_service, "generate_structured_output", fake_generate_structured_output)
    monkeypatch.setattr(
        generate,
        "validate_mermaid_syntax",
        lambda diagram: MermaidValidationResult(valid=True),
    )

    response = client.post(
        "/generate/stream",
        json={"username": "acme", "repo": "demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 200
    payloads = parse_sse_payloads(response.text)
    events = [payload["status"] for payload in payloads if "status" in payload]

    assert "started" in events
    assert "explanation_sent" in events
    assert "graph_sent" in events
    assert "graph" in events
    assert "graph_retry" in events
    assert "graph_validating" in events
    assert "diagram_compiling" in events
    assert events[-1] == "complete"
    assert payloads[-1]["graph"]["nodes"][0]["path"] == "src/main.py"
    assert payloads[-1]["tech_stacks"] == ["Python", "FastAPI"]
    assert "techStacks" not in payloads[-1]["graph"]
    assert all("techStacks" not in payload["graph"] for payload in payloads if "graph" in payload)
    assert payloads[0]["cost_summary"]["kind"] == "estimate"
    assert payloads[-1]["cost_summary"]["kind"] == "actual"


def test_generate_stream_requires_user_key_above_free_input_limit(monkeypatch):
    monkeypatch.setattr(
        generate,
        "_get_github_data",
        lambda username, repo, github_pat=None: SimpleNamespace(
            default_branch="main",
            file_tree="src/main.py",
            readme="# readme",
        ),
    )
    monkeypatch.setattr(generate, "get_model", lambda: "gpt-5.4-mini")

    async def fake_estimate_generation_cost(**kwargs):
        return {
            "cost_summary": {"kind": "estimate", "display": "$0.01 USD"},
            "pricing": SimpleNamespace(input_per_million_usd=0.75, output_per_million_usd=4.5),
            "pricing_model": "gpt-5.4-mini",
            "estimated_input_tokens": 100_001,
            "estimated_output_tokens": 18_000,
            "explanation_input_tokens": 100_001,
            "graph_static_input_tokens": 200,
        }

    async def unexpected_stream_completion(**kwargs):
        raise AssertionError("generation should stop before model calls")

    monkeypatch.setattr(generate, "estimate_generation_cost", fake_estimate_generation_cost)
    monkeypatch.setattr(generate.openai_service, "stream_completion", unexpected_stream_completion)

    response = client.post(
        "/generate/stream",
        json={"username": "acme", "repo": "demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 200
    payloads = parse_sse_payloads(response.text)
    assert payloads[-1]["status"] == "error"
    assert payloads[-1]["error_code"] == "API_KEY_REQUIRED"
    assert "100,000" in payloads[-1]["error"]


def test_generate_stream_rejects_private_repository(monkeypatch):
    def private_repo(*args, **kwargs):
        raise generate.PrivateRepositoryUnsupportedError("Private repositories are not supported.")

    monkeypatch.setattr(generate, "_get_github_data", private_repo)

    response = client.post(
        "/generate/stream",
        json={"username": "acme", "repo": "private-demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 200
    payloads = parse_sse_payloads(response.text)
    assert payloads[-1]["status"] == "error"
    assert payloads[-1]["error_code"] == "PRIVATE_REPOSITORY_UNSUPPORTED"
    assert payloads[-1]["error"] == "Private repositories are not supported. Please use a public repository."


def test_generate_stream_completes_without_storage(monkeypatch):
    monkeypatch.setattr(
        generate,
        "_get_github_data",
        lambda username, repo, github_pat=None: SimpleNamespace(
            default_branch="main",
            file_tree="src/main.py",
            readme="# readme",
        ),
    )
    monkeypatch.setattr(generate, "get_model", lambda: "gpt-5.4-mini")
    monkeypatch.setattr(generate.diagram_state_repository, "is_configured", lambda: False)
    monkeypatch.setattr(
        generate.diagram_state_repository,
        "persist_terminal_session_audit",
        lambda **kwargs: (_ for _ in ()).throw(AssertionError("audit persistence should be skipped")),
    )
    monkeypatch.setattr(
        generate.diagram_state_repository,
        "save_successful_diagram_state",
        lambda **kwargs: (_ for _ in ()).throw(AssertionError("state persistence should be skipped")),
    )
    posted_payloads = []
    monkeypatch.setattr(
        generate,
        "post_generated_diagram_json",
        lambda payload: posted_payloads.append(payload)
        or {
            "ok": False,
            "status": "failed",
            "url": "https://example.com/ingest",
            "status_code": 500,
            "response_text": "boom",
            "error": "Ingest request failed with HTTP 500.",
        },
    )

    async def fake_estimate_generation_cost(**kwargs):
        return {
            "cost_summary": {"kind": "estimate", "display": "$0.01 USD"},
            "pricing": SimpleNamespace(input_per_million_usd=0.75, output_per_million_usd=4.5),
            "pricing_model": "gpt-5.4-mini",
            "estimated_input_tokens": 100,
            "estimated_output_tokens": 18_000,
            "explanation_input_tokens": 100,
            "graph_static_input_tokens": 200,
        }

    async def fake_stream_completion(**kwargs):
        async def generator():
            yield "<explanation>Repo explanation</explanation>"

        future = asyncio.get_running_loop().create_future()
        future.set_result(
            GenerationTokenUsage(input_tokens=100, output_tokens=50, total_tokens=150)
        )
        return generator(), future

    async def fake_generate_structured_output(**kwargs):
        return (
            generate.DiagramGraph.model_validate(
                {
                    "groups": [],
                    "nodes": [{
                        "id": "api",
                        "label": "API",
                        "type": "service",
                        "description": None,
                        "groupId": None,
                        "path": "src/main.py",
                        "shape": None,
                    }],
                    "edges": [],
                    "techStacks": ["Python"],
                }
            ),
            '{"groups":[],"nodes":[{"id":"api","label":"API","type":"service","path":"src/main.py"}],"edges":[]}',
            GenerationTokenUsage(input_tokens=60, output_tokens=30, total_tokens=90),
        )

    monkeypatch.setattr(generate, "estimate_generation_cost", fake_estimate_generation_cost)
    monkeypatch.setattr(generate.openai_service, "stream_completion", fake_stream_completion)
    monkeypatch.setattr(generate.openai_service, "generate_structured_output", fake_generate_structured_output)
    monkeypatch.setattr(
        generate,
        "validate_mermaid_syntax",
        lambda diagram: MermaidValidationResult(valid=True),
    )

    response = client.post(
        "/generate/stream",
        json={"username": "acme", "repo": "demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 200
    payloads = parse_sse_payloads(response.text)
    assert payloads[-1]["status"] == "complete"
    assert posted_payloads[0]["username"] == "acme"
    assert posted_payloads[0]["repo"] == "demo"
    assert posted_payloads[0]["diagram"] == payloads[-1]["diagram"]
    assert posted_payloads[0]["explanation"] == payloads[-1]["explanation"]
    assert posted_payloads[0]["graph"] == payloads[-1]["graph"]
    assert posted_payloads[0]["latestSessionSummary"]["sessionId"] == payloads[-1]["session_id"]
    assert "techStacks" not in posted_payloads[0]
    assert "techStacks" not in posted_payloads[0]["graph"]
    assert payloads[-1]["ingest_result"] == {
        "ok": False,
        "status": "failed",
        "url": "https://example.com/ingest",
        "status_code": 500,
        "response_text": "boom",
        "error": "Ingest request failed with HTTP 500.",
    }
    assert payloads[-1]["storage_result"] == {
        "ok": False,
        "status": "skipped",
        "error": "S3 artifact storage is not configured.",
    }


def test_generate_stream_rewrites_default_key_billing_errors(monkeypatch):
    monkeypatch.setattr(
        generate,
        "_get_github_data",
        lambda username, repo, github_pat=None: SimpleNamespace(
            default_branch="main",
            file_tree="src/main.py",
            readme="# readme",
        ),
    )
    monkeypatch.setattr(generate, "get_model", lambda: "gpt-5.4-mini")
    monkeypatch.setattr(generate.diagram_state_repository, "is_configured", lambda: True)
    monkeypatch.setattr(
        generate.diagram_state_repository,
        "persist_terminal_session_audit",
        lambda **kwargs: None,
    )

    async def fake_estimate_generation_cost(**kwargs):
        return {
            "cost_summary": {"kind": "estimate", "display": "$0.01 USD"},
            "pricing": SimpleNamespace(input_per_million_usd=0.75, output_per_million_usd=4.5),
            "pricing_model": "gpt-5.4-mini",
            "estimated_input_tokens": 100,
            "estimated_output_tokens": 18_000,
            "explanation_input_tokens": 100,
            "graph_static_input_tokens": 200,
        }

    async def fake_stream_completion(**kwargs):
        raise RuntimeError(
            "Error code: 429 - {'error': {'message': 'You exceeded your current quota, "
            "please check your plan and billing details.', 'type': 'insufficient_quota'}}"
        )

    monkeypatch.setattr(generate, "estimate_generation_cost", fake_estimate_generation_cost)
    monkeypatch.setattr(generate.openai_service, "stream_completion", fake_stream_completion)

    response = client.post(
        "/generate/stream",
        json={"username": "acme", "repo": "demo", "github_pat": "github_pat_test"},
    )

    assert response.status_code == 200
    payloads = parse_sse_payloads(response.text)
    assert payloads[-1]["status"] == "error"
    assert payloads[-1]["error_code"] == "DEFAULT_OPENAI_KEY_QUOTA_EXHAUSTED"
    assert "default OpenAI key is temporarily unavailable" in payloads[-1]["error"]
