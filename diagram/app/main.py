import os

from api_analytics.fastapi import Analytics
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.errors import HealthResponse, RootResponse, api_success
from app.core.observability import log_event
from app.generate import generate_controller

app = FastAPI(
    title="GitDiagram 다이어그램 생성 API",
    description=(
        "GitHub 저장소를 분석해 설명, 구조화된 그래프, Mermaid 다이어그램을 생성하는 API입니다. "
        "비용 조회 API와 Server-Sent Events 기반 생성 스트림 API를 제공합니다."
    ),
    version="0.1.0",
    openapi_tags=[
        {
            "name": "AI 생성",
            "description": "GitHub 저장소 분석, 비용 조회, Mermaid 다이어그램 생성을 담당합니다.",
        },
        {
            "name": "상태",
            "description": "서비스 상태 확인용 엔드포인트입니다.",
        },
    ],
)

cors_origins = os.getenv("CORS_ORIGINS")
if cors_origins:
    origins = [origin.strip() for origin in cors_origins.split(",") if origin.strip()]
else:
    origins = [
        "http://localhost:3000",
        "https://gitdiagram.com",
        "https://www.gitdiagram.com",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

api_analytics_key = os.getenv("API_ANALYTICS_KEY")
if api_analytics_key:
    app.add_middleware(Analytics, api_key=api_analytics_key)

app.include_router(generate_controller.router)


@app.get(
    "/",
    tags=["상태"],
    summary="API 기본 응답",
    description="API 서버가 정상적으로 응답하는지 간단히 확인합니다.",
    response_model=RootResponse,
)
async def root():
    return api_success(message="Hello from GitDiagram API!")


@app.get(
    "/healthz",
    tags=["상태"],
    summary="헬스 체크",
    description="서비스 프로세스가 살아 있고 기본 요청 처리가 가능한지 확인합니다.",
    response_model=HealthResponse,
)
async def healthz():
    log_event("healthz.ok")
    return api_success(status="ok")
