from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal

from pydantic import AliasChoices, BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

ArtifactVisibility = Literal["public", "private"]


class GenerateRequest(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel,
        extra="forbid",
        populate_by_name=True,
    )

    username: str = Field(
        min_length=1,
        description="GitHub 저장소 소유자 이름입니다.",
        examples=["openai"],
    )
    repo: str = Field(
        min_length=1,
        description="분석할 GitHub 저장소 이름입니다.",
        examples=["openai-python"],
    )
    commit_sha: str = Field(
        min_length=1,
        description="분석할 default branch 기준 commit SHA입니다.",
        examples=["9fceb02d0ae598e95dc970b74767f19372d61af8"],
    )
    github_pat: str = Field(
        min_length=1,
        description="GitHub 저장소 접근에 사용할 Personal Access Token입니다. 모든 생성/비용 조회 요청에서 필수입니다.",
        examples=["github_pat_..."],
    )
    owner_repo: str | None = Field(
        default=None,
        validation_alias=AliasChoices("ownerRepo", "jobId", "owner_repo", "job_id"),
        description="BE/GD 로그를 연결하기 위한 owner/repo 형식의 저장소 식별자입니다.",
        examples=["openai/openai-python"],
    )
    generation_run_id: str | None = Field(
        default=None,
        validation_alias=AliasChoices("generationRunId", "generation_run_id"),
        description="BE generation 1회 실행 단위 로그 상관관계 식별자입니다.",
        examples=["550e8400-e29b-41d4-a716-446655440000"],
    )


class ErrorResponse(BaseModel):
    ok: Literal[False] = Field(description="요청 처리 실패 여부입니다.")
    error: str = Field(description="사용자에게 표시할 오류 메시지입니다.")
    error_code: str = Field(description="클라이언트가 분기 처리할 수 있는 오류 코드입니다.")


class PricingRateResponse(BaseModel):
    input_per_million_usd: float = Field(description="입력 토큰 100만 개당 USD 가격입니다.")
    output_per_million_usd: float = Field(description="출력 토큰 100만 개당 USD 가격입니다.")


class GenerationUsageResponse(BaseModel):
    inputTokens: int = Field(description="입력 토큰 수입니다.")
    outputTokens: int = Field(description="출력 토큰 수입니다.")
    totalTokens: int = Field(description="총 토큰 수입니다.")
    reasoningTokens: int | None = Field(default=None, description="추론 토큰 수입니다.")
    cachedInputTokens: int | None = Field(default=None, description="캐시된 입력 토큰 수입니다.")


class CostSummaryResponse(BaseModel):
    kind: Literal["estimate", "actual"] | str = Field(description="비용 종류입니다. estimate 또는 actual입니다.")
    approximate: bool = Field(description="비용이 근사치인지 여부입니다.")
    amountUsd: float = Field(description="USD 기준 비용 숫자입니다.")
    display: str = Field(description="사용자 표시용 비용 문자열입니다.")
    pricingModel: str = Field(description="가격 계산에 사용한 정규화된 모델명입니다.")
    usage: GenerationUsageResponse = Field(description="비용 계산에 사용한 토큰 사용량입니다.")
    note: str | None = Field(default=None, description="비용 산정에 대한 보충 설명입니다.")


class GenerationCostResponse(BaseModel):
    ok: Literal[True] = Field(description="요청 처리 성공 여부입니다.")
    cost: str = Field(description="사용자 표시용 예상 비용입니다.")
    cost_summary: CostSummaryResponse = Field(description="예상 비용 상세 정보입니다.")
    model: str = Field(description="생성에 사용할 AI 모델명입니다.")
    pricing_model: str = Field(description="가격표 매칭에 사용한 모델명입니다.")
    estimated_input_tokens: int = Field(description="예상 입력 토큰 수입니다.")
    estimated_output_tokens: int = Field(description="예상 출력 토큰 수입니다.")
    pricing: PricingRateResponse = Field(description="모델별 토큰 단가입니다.")


class StreamEventExample(BaseModel):
    status: str = Field(description="현재 생성 단계입니다.")
    session_id: str | None = Field(default=None, description="생성 세션 ID입니다.")
    message: str | None = Field(default=None, description="단계별 안내 메시지입니다.")
    cost_summary: dict[str, Any] | None = Field(default=None, description="비용 요약입니다.")
    diagram: str | None = Field(default=None, description="완성된 Mermaid 다이어그램입니다.")
    explanation: str | None = Field(default=None, description="저장소 설명입니다.")
    graph: dict[str, Any] | None = Field(default=None, description="생성된 그래프 구조입니다.")
    error: str | None = Field(default=None, description="오류 메시지입니다.")
    error_code: str | None = Field(default=None, description="오류 코드입니다.")
    failure_stage: str | None = Field(default=None, description="실패한 생성 단계입니다.")
    validation_error: str | None = Field(default=None, description="검증 또는 생성 실패 원인 설명입니다.")


@dataclass(frozen=True)
class GithubData:
    default_branch: str
    commit_sha: str
    file_tree: str
    readme: str
    is_private: bool
    stargazer_count: int | None
