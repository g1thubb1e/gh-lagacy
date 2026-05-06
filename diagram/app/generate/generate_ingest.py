from __future__ import annotations

import os
import json
from typing import Any
from urllib.parse import urljoin

import requests

INGEST_PATH = "/ingest/test"
INGEST_SERVER_BASE_URL_ENV = "INGEST_SERVER_BASE_URL"
DEFAULT_INGEST_TIMEOUT_SECONDS = 10
INGEST_FILE_FIELD_NAME = "file"


def _read_env(name: str) -> str | None:
    value = (os.getenv(name) or "").strip()
    return value or None


def get_ingest_url() -> str | None:
    base_url = _read_env(INGEST_SERVER_BASE_URL_ENV)
    if not base_url:
        return None
    return urljoin(f"{base_url.rstrip('/')}/", INGEST_PATH.lstrip("/"))


def _build_ingest_file_name(payload: dict[str, Any]) -> str:
    username = str(payload.get("username") or "unknown").strip() or "unknown"
    repo = str(payload.get("repo") or "repository").strip() or "repository"
    safe_username = "".join(char if char.isalnum() or char in {"-", "_"} else "-" for char in username)
    safe_repo = "".join(char if char.isalnum() or char in {"-", "_"} else "-" for char in repo)
    return f"{safe_username}-{safe_repo}-diagram.json"


def post_generated_diagram_json(payload: dict[str, Any]) -> dict[str, Any]:
    ingest_url = get_ingest_url()
    if not ingest_url:
        return {
            "ok": False,
            "status": "skipped",
            "error": f"{INGEST_SERVER_BASE_URL_ENV} is not configured.",
        }

    file_name = _build_ingest_file_name(payload)
    file_content = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    response = requests.post(
        ingest_url,
        files={
            INGEST_FILE_FIELD_NAME: (
                file_name,
                file_content,
                "application/json",
            ),
        },
        timeout=DEFAULT_INGEST_TIMEOUT_SECONDS,
    )
    result = {
        "ok": response.ok,
        "status": "success" if response.ok else "failed",
        "url": ingest_url,
        "status_code": response.status_code,
        "response_text": response.text,
        "file_field": INGEST_FILE_FIELD_NAME,
        "file_name": file_name,
    }
    if not response.ok:
        result["error"] = f"Ingest request failed with HTTP {response.status_code}."
    return result
