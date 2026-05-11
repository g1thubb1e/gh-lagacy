from app.generate.generate_repository import (
    DiagramStateRepository,
    build_mermaid_artifact_payload,
)


def test_artifact_location_uses_gh_prefix(monkeypatch):
    monkeypatch.setenv("S3_ARTIFACT_BUCKET", "diagram-artifacts")
    repository = DiagramStateRepository()

    bucket, key = repository.locator.resolve_location(
        username="Acme",
        repo="Demo Repo",
        visibility="public",
    )

    assert bucket == "diagram-artifacts"
    assert key == "gh/acme/demo%20repo.json"


def test_mermaid_artifact_payload_stores_minimal_mermaid_json():
    payload = build_mermaid_artifact_payload(
        username="acme",
        repo="demo",
        commit_sha="abc123",
        diagram="flowchart TD\n  A --> B",
        audit={
            "createdAt": "2026-05-11T00:00:00+00:00",
            "updatedAt": "2026-05-11T00:01:00+00:00",
        },
    )

    assert payload == {
        "version": 1,
        "username": "acme",
        "repo": "demo",
        "commitSha": "abc123",
        "diagram": "flowchart TD\n  A --> B",
        "generatedAt": "2026-05-11T00:01:00+00:00",
    }
