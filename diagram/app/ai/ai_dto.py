from __future__ import annotations

from typing import Literal, TypeVar

from pydantic import BaseModel

ReasoningEffort = Literal["low", "medium", "high"]
StructuredOutputModel = TypeVar("StructuredOutputModel", bound=BaseModel)
