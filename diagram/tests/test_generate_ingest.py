import requests

from app.generate.generate_ingest import (
    get_ingest_timeout_seconds,
    get_ingest_url,
    post_generated_diagram_json,
)


def test_get_ingest_url_uses_configured_base_url(monkeypatch):
    monkeypatch.setenv("INGEST_SERVER_BASE_URL", "https://example.com/api/")

    assert get_ingest_url() == "https://example.com/api/ingest"


def test_post_generated_diagram_json_posts_json_body(monkeypatch):
    posted = {}

    class FakeResponse:
        ok = True
        status_code = 200
        text = "accepted"

    def fake_post(url, *, json, timeout):
        posted["url"] = url
        posted["json"] = json
        posted["timeout"] = timeout
        return FakeResponse()

    monkeypatch.setenv("INGEST_SERVER_BASE_URL", "https://example.com")
    monkeypatch.setattr(requests, "post", fake_post)

    payload = {"username": "acme", "repo": "demo", "diagram": "flowchart TD", "graph": {"nodes": []}}

    assert post_generated_diagram_json(payload) == {
        "ok": True,
        "status": "success",
        "url": "https://example.com/ingest",
        "status_code": 200,
        "response_text": "accepted",
    }
    assert posted == {
        "url": "https://example.com/ingest",
        "json": payload,
        "timeout": 60,
    }


def test_get_ingest_timeout_seconds_uses_configured_value(monkeypatch):
    monkeypatch.setenv("INGEST_TIMEOUT_SECONDS", "120")

    assert get_ingest_timeout_seconds() == 120


def test_post_generated_diagram_json_skips_when_base_url_is_missing(monkeypatch):
    def unexpected_post(*args, **kwargs):
        raise AssertionError("post should be skipped")

    monkeypatch.delenv("INGEST_SERVER_BASE_URL", raising=False)
    monkeypatch.setattr(requests, "post", unexpected_post)

    assert post_generated_diagram_json({"diagram": "flowchart TD"}) == {
        "ok": False,
        "status": "skipped",
        "error": "INGEST_SERVER_BASE_URL is not configured.",
    }


def test_post_generated_diagram_json_returns_failed_response(monkeypatch):
    class FakeResponse:
        ok = False
        status_code = 500
        text = "boom"

    monkeypatch.setenv("INGEST_SERVER_BASE_URL", "https://example.com")
    monkeypatch.setattr(requests, "post", lambda *args, **kwargs: FakeResponse())

    assert post_generated_diagram_json({"diagram": "flowchart TD"}) == {
        "ok": False,
        "status": "failed",
        "url": "https://example.com/ingest",
        "status_code": 500,
        "response_text": "boom",
        "error": "Ingest request failed with HTTP 500.",
    }
