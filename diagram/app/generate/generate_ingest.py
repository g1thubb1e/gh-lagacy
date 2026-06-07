from __future__ import annotations

import os
from typing import Any
from urllib.parse import urljoin

import requests

INGEST_PATH = "/ingest"
BE_SERVER_BASE_URL_ENV = "BE_SERVER_BASE_URL"
BE_SERVER_TIMEOUT_SECONDS_ENV = "BE_SERVER_TIMEOUT_SECONDS"
DEFAULT_BE_SERVER_TIMEOUT_SECONDS = 60


def _read_env(name: str) -> str | None:
    value = (os.getenv(name) or "").strip()
    return value or None


def get_ingest_url() -> str | None:
    base_url = _read_env(BE_SERVER_BASE_URL_ENV)
    if not base_url:
        return None
    return urljoin(f"{base_url.rstrip('/')}/", INGEST_PATH.lstrip("/"))


def get_ingest_timeout_seconds() -> float:
    raw_timeout = _read_env(BE_SERVER_TIMEOUT_SECONDS_ENV)
    if not raw_timeout:
        return DEFAULT_BE_SERVER_TIMEOUT_SECONDS

    try:
        timeout = float(raw_timeout)
    except ValueError:
        return DEFAULT_BE_SERVER_TIMEOUT_SECONDS

    return timeout if timeout > 0 else DEFAULT_BE_SERVER_TIMEOUT_SECONDS


def post_generated_diagram_json(payload: dict[str, Any]) -> dict[str, Any]:
    ingest_url = get_ingest_url()
    if not ingest_url:
        return {
            "ok": False,
            "status": "skipped",
            "error": f"{BE_SERVER_BASE_URL_ENV} is not configured.",
        }

    response = requests.post(
        ingest_url,
        json=payload,
        timeout=get_ingest_timeout_seconds(),
    )
    result = {
        "ok": response.ok,
        "status": "success" if response.ok else "failed",
        "url": ingest_url,
        "status_code": response.status_code,
        "response_body_length": len(response.text or ""),
    }
    if not response.ok:
        result["error"] = f"Ingest request failed with HTTP {response.status_code}."
    return result
