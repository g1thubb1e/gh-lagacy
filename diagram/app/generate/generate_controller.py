from __future__ import annotations

from fastapi import APIRouter, Body, Request

from app.generate.generate_dto import (
    ErrorResponse,
    GenerateRequest,
    GenerationCostResponse,
    StreamEventExample,
)
from app.generate.generate_service import generate_stream, get_generation_cost

router = APIRouter(prefix="/generate", tags=["AI 생성"])


async def get_generation_cost_endpoint(
    request: Request,
    payload: GenerateRequest = Body(
        ...,
        description="비용을 조회할 GitHub 저장소 정보입니다.",
    ),
):
    return await get_generation_cost(request, payload)


async def generate_stream_endpoint(
    request: Request,
    payload: GenerateRequest = Body(
        ...,
        description="다이어그램을 생성할 GitHub 저장소 정보입니다.",
    ),
):
    return await generate_stream(request, payload)


router.add_api_route(
    "/cost",
    get_generation_cost_endpoint,
    methods=["POST"],
    summary="다이어그램 생성 예상 비용 조회",
    description=(
        "GitHub 저장소의 파일 트리와 README를 기준으로 AI 다이어그램 생성에 필요한 "
        "예상 토큰 수와 예상 비용을 계산합니다. 사용자 API 키가 있으면 더 정확한 "
        "입력 토큰 계산을 시도합니다."
    ),
    response_model=GenerationCostResponse | ErrorResponse,
    responses={
        200: {
            "description": "비용 조회 성공 또는 비즈니스 오류",
        },
        400: {
            "description": "잘못된 요청",
            "model": ErrorResponse,
        },
    },
)
router.add_api_route(
    "/stream",
    generate_stream_endpoint,
    methods=["POST"],
    summary="Mermaid 다이어그램 생성 스트림",
    description=(
        "GitHub 저장소를 분석해 설명, 그래프 구조, Mermaid 다이어그램을 생성합니다. "
        "응답은 Server-Sent Events(text/event-stream) 형식이며 단계별 진행 상태와 "
        "최종 결과 또는 오류를 순차적으로 전송합니다."
    ),
    responses={
        200: {
            "description": "SSE 생성 스트림",
            "content": {
                "text/event-stream": {
                    "schema": StreamEventExample.model_json_schema(),
                    "example": (
                        'data: {"status":"started","session_id":"...","message":"Starting generation process..."}\n\n'
                        'data: {"status":"complete","session_id":"...","diagram":"flowchart TD..."}\n\n'
                    )
                }
            },
        },
        400: {
            "description": "잘못된 요청",
            "model": ErrorResponse,
        },
    },
)
