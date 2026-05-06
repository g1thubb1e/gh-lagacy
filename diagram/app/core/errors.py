from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class RootResponse(BaseModel):
    ok: Literal[True] = Field(description="요청 처리 성공 여부입니다.")
    message: str = Field(description="API 기본 인사 메시지입니다.")


class HealthResponse(BaseModel):
    ok: Literal[True] = Field(description="요청 처리 성공 여부입니다.")
    status: str = Field(description="서비스 상태입니다.")


def api_success(**data):
    payload = {"ok": True}
    payload.update(data)
    return payload
