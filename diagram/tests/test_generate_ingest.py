import json

import requests

from app.generate.generate_ingest import get_ingest_url, post_generated_diagram_json


def test_get_ingest_url_uses_configured_base_url(monkeypatch):
    monkeypatch.setenv("INGEST_SERVER_BASE_URL", "https://example.com/api/")

    assert get_ingest_url() == "https://example.com/api/ingest/test"


def test_post_generated_diagram_json_posts_multipart_file(monkeypatch):
    posted = {}

    class FakeResponse:
        ok = True
        status_code = 200
        text = "accepted"

    def fake_post(url, *, files, timeout):
        posted["url"] = url
        posted["files"] = files
        posted["timeout"] = timeout
        return FakeResponse()

    monkeypatch.setenv("INGEST_SERVER_BASE_URL", "https://example.com")
    monkeypatch.setattr(requests, "post", fake_post)

    payload = {"username": "acme", "repo": "demo", "diagram": "flowchart TD", "graph": {"nodes": []}}

    assert post_generated_diagram_json(payload) == {
        "ok": True,
        "status": "success",
        "url": "https://example.com/ingest/test",
        "status_code": 200,
        "response_text": "accepted",
        "file_field": "file",
        "file_name": "acme-demo-diagram.json",
    }
    file_name, file_content, content_type = posted["files"]["file"]
    assert posted == {
        "url": "https://example.com/ingest/test",
        "files": {
            "file": (
                file_name,
                file_content,
                content_type,
            ),
        },
        "timeout": 10,
    }
    assert file_name == "acme-demo-diagram.json"
    assert json.loads(file_content.decode("utf-8")) == payload
    assert content_type == "application/json"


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
        "url": "https://example.com/ingest/test",
        "status_code": 500,
        "response_text": "boom",
        "file_field": "file",
        "file_name": "unknown-repository-diagram.json",
        "error": "Ingest request failed with HTTP 500.",
    }
