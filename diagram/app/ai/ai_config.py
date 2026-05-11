from __future__ import annotations

import os

DEFAULT_OPENAI_MODEL = "gpt-5.4-mini"


def _read_env(name: str) -> str | None:
    value = os.getenv(name, "").strip()
    return value or None


def get_model() -> str:
    return _read_env("OPENAI_MODEL") or DEFAULT_OPENAI_MODEL
