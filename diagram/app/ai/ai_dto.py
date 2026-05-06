from __future__ import annotations

from typing import Literal, TypeVar

from pydantic import BaseModel

AIProvider = Literal["openai", "openrouter"]
ReasoningEffort = Literal["low", "medium", "high"]
StructuredOutputModel = TypeVar("StructuredOutputModel", bound=BaseModel)
