import base64

import requests

from app.generate.generate_gateway import GitHubService


def test_get_github_data_uses_commit_sha_for_tree_and_readme(monkeypatch):
    requested_urls = []

    class FakeResponse:
        ok = True
        status_code = 200
        text = "ok"

        def __init__(self, payload):
            self._payload = payload

        def json(self):
            return self._payload

    def fake_get(url, *, headers, timeout):
        requested_urls.append(url)
        if url == "https://api.github.com/repos/acme/demo":
            return FakeResponse(
                {
                    "default_branch": "main",
                    "private": False,
                    "stargazers_count": 7,
                }
            )
        if url == "https://api.github.com/repos/acme/demo/git/commits/abc123":
            return FakeResponse({"tree": {"sha": "tree123"}})
        if url == "https://api.github.com/repos/acme/demo/git/trees/tree123?recursive=1":
            return FakeResponse(
                {
                    "tree": [
                        {"path": "src/main.py"},
                        {"path": "node_modules/pkg/index.js"},
                    ]
                }
            )
        if url == "https://api.github.com/repos/acme/demo/readme?ref=abc123":
            return FakeResponse(
                {
                    "content": base64.b64encode(b"# Demo").decode("ascii"),
                    "encoding": "base64",
                }
            )
        raise AssertionError(f"unexpected url: {url}")

    monkeypatch.setattr(requests, "get", fake_get)

    data = GitHubService("github_pat_test").get_github_data("acme", "demo", "abc123")

    assert data.default_branch == "main"
    assert data.commit_sha == "abc123"
    assert data.file_tree == "src/main.py"
    assert data.readme == "# Demo"
    assert data.stargazer_count == 7
    assert "https://api.github.com/repos/acme/demo/git/commits/abc123" in requested_urls
    assert "https://api.github.com/repos/acme/demo/readme?ref=abc123" in requested_urls
