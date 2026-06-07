from __future__ import annotations

import base64
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import quote

import requests

from app.generate.generate_dto import GithubData

EXCLUDED_PATTERNS = [
    "node_modules/",
    "vendor/",
    "venv/",
    ".min.",
    ".pyc",
    ".pyo",
    ".pyd",
    ".so",
    ".dll",
    ".class",
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".ico",
    ".svg",
    ".ttf",
    ".woff",
    ".webp",
    "__pycache__/",
    ".cache/",
    ".tmp/",
    "yarn.lock",
    "poetry.lock",
    "*.log",
    ".vscode/",
    ".idea/",
]


class PrivateRepositoryUnsupportedError(ValueError):
    pass


def _should_include_file(path: str) -> bool:
    lower_path = path.lower()
    return not any(pattern in lower_path for pattern in EXCLUDED_PATTERNS)


def _fetch_json(url: str, headers: dict[str, str], not_found_message: str) -> dict:
    response = requests.get(url, headers=headers, timeout=30)
    if response.status_code == 404:
        raise ValueError(not_found_message)
    if not response.ok:
        raise ValueError(f"GitHub request failed ({response.status_code}): {response.text}")
    return response.json()


class GitHubService:
    def __init__(self, pat: str):
        self.github_token = pat.strip()
        if not self.github_token:
            raise ValueError("github_pat is required.")

    def _get_headers(self) -> dict[str, str]:
        return {
            "Authorization": f"token {self.github_token}",
            "Accept": "application/vnd.github+json",
        }

    def get_repo_metadata(self, username: str, repo: str) -> tuple[str, bool, int | None]:
        data = _fetch_json(
            f"https://api.github.com/repos/{username}/{repo}",
            self._get_headers(),
            "Repository not found.",
        )
        stargazer_count = data.get("stargazers_count")
        if not isinstance(stargazer_count, int):
            stargazer_count = None
        return data.get("default_branch") or "main", bool(data.get("private")), stargazer_count

    def get_file_content(self, username: str, repo: str, path: str, ref: str) -> str | None:
        try:
            url = f"https://api.github.com/repos/{username}/{repo}/contents/{path}"
            if ref:
                url += f"?ref={ref}"
            data = _fetch_json(url, self._get_headers(), f"File not found: {path}")
            content = data.get("content")
            if not isinstance(content, str) or not content:
                return None
            encoding = data.get("encoding")
            if encoding == "base64":
                return base64.b64decode(content).decode("utf-8")
            return content
        except ValueError:
            return None

    def get_commit_tree_sha(self, username: str, repo: str, commit_sha: str) -> str:
        data = _fetch_json(
            f"https://api.github.com/repos/{username}/{repo}/git/commits/{commit_sha}",
            self._get_headers(),
            "Commit not found.",
        )
        tree = data.get("tree")
        tree_sha = tree.get("sha") if isinstance(tree, dict) else None
        if not isinstance(tree_sha, str) or not tree_sha:
            raise ValueError("Could not resolve commit tree.")
        return tree_sha

    def get_github_file_paths_as_list(self, username: str, repo: str, tree_sha: str) -> str:
        data = _fetch_json(
            f"https://api.github.com/repos/{username}/{repo}/git/trees/{tree_sha}?recursive=1",
            self._get_headers(),
            "Could not fetch repository file tree.",
        )
        paths = [
            item.get("path")
            for item in (data.get("tree") or [])
            if isinstance(item.get("path"), str) and _should_include_file(item["path"])
        ]
        if not paths:
            raise ValueError(
                "Could not fetch repository file tree. Repository might be empty or inaccessible."
            )
        return "\n".join(paths)

    def get_github_readme(self, username: str, repo: str, commit_sha: str) -> str:
        encoded_ref = quote(commit_sha, safe="")
        data = _fetch_json(
            f"https://api.github.com/repos/{username}/{repo}/readme?ref={encoded_ref}",
            self._get_headers(),
            "No README found for the specified repository.",
        )
        content = data.get("content")
        if not isinstance(content, str) or not content:
            raise ValueError("No README found for the specified repository.")

        encoding = data.get("encoding")
        if encoding == "base64":
            return base64.b64decode(content).decode("utf-8")
        return content

    def get_github_data(self, username: str, repo: str, commit_sha: str) -> GithubData:
        default_branch, is_private, stargazer_count = self.get_repo_metadata(username, repo)
        if is_private:
            raise PrivateRepositoryUnsupportedError("Private repositories are not supported.")
        tree_sha = self.get_commit_tree_sha(username, repo, commit_sha)
        with ThreadPoolExecutor(max_workers=2) as executor:
            file_tree_future = executor.submit(
                self.get_github_file_paths_as_list, username, repo, tree_sha
            )
            readme_future = executor.submit(self.get_github_readme, username, repo, commit_sha)
            file_tree = file_tree_future.result()
            readme = readme_future.result()
        return GithubData(
            default_branch=default_branch,
            commit_sha=commit_sha,
            file_tree=file_tree,
            readme=readme,
            is_private=is_private,
            stargazer_count=stargazer_count,
        )
