from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class MermaidValidationResult:
    valid: bool
    message: str | None = None
    line: int | None = None
    token: str | None = None
    expected: list[str] | None = None
