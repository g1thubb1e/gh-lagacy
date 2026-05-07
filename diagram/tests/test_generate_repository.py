from app.generate.generate_repository import DiagramStateRepository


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
