from __future__ import annotations

import json
import logging
import time


logger = logging.getLogger("gitdiagram.api")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")


_EVENT_NAMES = {
    "generate.stream.started": "생성 스트림 시작",
    "generate.stream.finished": "생성 스트림 종료",
    "generate.stream.completed": "생성 스트림 완료",
    "generate.stream.failed": "생성 스트림 실패",
    "generate.github.fetch_started": "GitHub 데이터 조회 시작",
    "generate.github.fetch_succeeded": "GitHub 데이터 조회 완료",
    "generate.cost.estimated": "생성 비용 추정 완료",
    "generate.explanation.started": "설명 생성 시작",
    "generate.explanation.succeeded": "설명 생성 완료",
    "generate.graph.attempt_started": "그래프 생성 시도 시작",
    "generate.graph.validation_failed": "그래프 검증 실패",
    "generate.graph.validation_succeeded": "그래프 검증 성공",
    "generate.diagram.compile_started": "다이어그램 컴파일 시작",
    "generate.diagram.compile_succeeded": "다이어그램 컴파일 완료",
    "generate.persistence.started": "생성 결과 저장 시작",
    "generate.persistence.audit_failed": "감사 정보 저장 실패",
    "generate.persistence.success_state_failed": "성공 결과 저장 실패",
    "generate.ingest.success": "BE 생성 결과 전달 성공",
    "generate.ingest.skipped": "BE 생성 결과 전달 건너뜀",
    "generate.ingest.failed": "BE 생성 결과 전달 실패",
}


def log_event(event: str, **fields):
    logger.info(
        json.dumps(
            {
                "event": event,
                "event_name": _EVENT_NAMES.get(event, "알 수 없는 이벤트"),
                **fields,
            },
            default=str,
        )
    )


class Timer:
    def __init__(self):
        self.start = time.perf_counter()

    def elapsed_ms(self) -> int:
        return int((time.perf_counter() - self.start) * 1000)
