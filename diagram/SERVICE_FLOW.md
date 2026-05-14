# Service Flow

이 문서는 현재 레이어드 아키텍처 기준으로 서비스 전체 흐름을 파일과 함수 단위로 따라갑니다.

## 1. 애플리케이션 부팅 흐름

1. `app/main.py`에서 `FastAPI()` 앱을 생성합니다.
2. `app/main.py`에서 API Analytics 미들웨어를 설정합니다.
3. `app/main.py`에서 `app.generate.generate_controller.router`를 등록합니다.
4. `app/generate/generate_controller.py`에서 `/generate/cost` 요청을 `generate_service.get_generation_cost()`에 연결합니다.
5. `app/generate/generate_controller.py`에서 `/generate/stream` 요청을 `generate_service.generate_stream()`에 연결합니다.
6. `app/main.py`의 `root()`는 `/` 기본 응답을 반환합니다.
7. `app/main.py`의 `healthz()`는 `/healthz`에서 서비스 상태를 반환합니다.

## 2. 비용 조회 흐름: POST /generate/cost

1. `app/generate/generate_controller.py`의 라우터가 `/generate/cost` 요청을 받습니다.
2. 라우터는 `app/generate/generate_service.py`의 `get_generation_cost()`를 실행합니다.
3. `get_generation_cost()`는 `app/generate/generate_dto.py`의 `GenerateRequest`로 요청 payload를 검증합니다.
4. 검증 실패 시 `VALIDATION_ERROR` 응답을 반환합니다.
5. 검증 성공 시 `app/ai/ai_config.py`의 `get_model()`로 OpenAI 모델명을 결정합니다.
6. `get_generation_cost()`는 `asyncio.to_thread()`로 `_get_github_data()`를 실행합니다.
7. `_get_github_data()`는 `app/generate/generate_gateway.py`의 `GitHubService`를 생성합니다.
8. `GitHubService.get_github_data()`는 `get_repo_metadata()`로 기본 브랜치, private 여부, star 수를 조회합니다.
9. `GitHubService.get_github_data()`는 요청의 `commitSha`로 commit tree SHA를 조회합니다.
10. `GitHubService.get_github_data()`는 commit tree SHA 기반 `get_github_file_paths_as_list()`와 `commitSha` ref 기반 `get_github_readme()`를 병렬 실행합니다.
11. `get_github_file_paths_as_list()`는 GitHub tree API 결과에서 제외 패턴을 걸러 file tree 문자열을 만듭니다.
12. `get_github_readme()`는 GitHub README API 결과를 읽고 base64이면 디코딩합니다.
13. `GitHubService.get_github_data()`는 `GithubData`를 반환합니다.
14. `get_generation_cost()`는 `app/pricing/pricing_estimator.py`의 `estimate_generation_cost()`를 실행합니다.
15. `estimate_generation_cost()`는 `_count_prompt_input_tokens()`로 설명 프롬프트와 그래프 프롬프트의 input token 수를 계산합니다.
16. `_count_prompt_input_tokens()`는 가능한 경우 서버 기본 키로 `OpenAIService.count_input_tokens()`를 실행합니다.
17. 정확한 token count가 불가능하거나 실패하면 `OpenAIService.estimate_tokens()` 로컬 추정값을 사용합니다.
18. `estimate_generation_cost()`는 `pricing_service.create_estimate_cost_summary()`로 비용 요약을 만듭니다.
19. `create_estimate_cost_summary()`는 `GenerationTokenUsage`를 만들고 `create_cost_summary()`를 실행합니다.
20. `create_cost_summary()`는 `estimate_text_token_cost_usd()`로 USD 비용을 계산합니다.
21. `get_generation_cost()`는 비용 정보를 JSON 응답으로 반환합니다.
22. 예외 발생 시 `COST_ESTIMATION_FAILED` 응답을 반환합니다.

## 3. 생성 스트림 진입 흐름: POST /generate/stream

1. `app/generate/generate_controller.py`의 라우터가 `/generate/stream` 요청을 받습니다.
2. 라우터는 `app/generate/generate_service.py`의 `generate_stream()`을 실행합니다.
3. `generate_stream()`은 `GenerateRequest`로 요청 payload를 검증합니다.
4. 검증 실패 시 `VALIDATION_ERROR` 응답을 반환합니다.
5. 검증 성공 시 내부 async generator인 `event_generator()`를 정의합니다.
6. `generate_stream()`은 `StreamingResponse(event_generator(), media_type="text/event-stream")`를 반환합니다.

## 4. 스트림 초기화와 감사 정보 생성

1. `event_generator()`는 `Timer()`를 생성합니다.
2. `event_generator()`는 `get_model()`로 OpenAI 모델명을 결정합니다.
3. `event_generator()`는 `_create_session_audit()`로 session audit dict를 만듭니다.
4. `event_generator()`는 usage list와 storage visibility를 초기화합니다.
5. `event_generator()`는 내부 함수 `persist_terminal_audit()`를 정의합니다.
6. `persist_terminal_audit()`는 `DiagramStateRepository.is_configured()`가 false이면 저장을 생략합니다.
7. 저장소가 설정되어 있으면 `persist_terminal_audit()`는 `DiagramStateRepository.persist_terminal_session_audit()`를 thread에서 실행합니다.
8. `event_generator()`는 내부 함수 `persist_successful_state()`를 정의합니다.
9. `persist_successful_state()`는 R2 artifact storage가 설정되어 있으면 `DiagramStateRepository.save_successful_diagram_state()`를 실행합니다.
10. `event_generator()`는 public 저장소인 경우 browse index 갱신을 background task로 예약하는 `schedule_public_browse_index_update()`를 정의합니다.
11. `event_generator()`는 `_stream_event_payload()`로 기본 `status`, `session_id`만 남기고, `explanation` 이벤트에는 `data.explanation`, `tech_stack` 이벤트에는 `data.tech_stacks`를 추가한 뒤 `_sse_message()`를 통해 SSE 문자열로 변환합니다.

## 5. GitHub 데이터 조회와 비용 산정

1. `event_generator()`는 `_ensure_client_connected()`로 클라이언트 연결 여부를 확인합니다.
2. `event_generator()`는 `asyncio.to_thread()`로 `_get_github_data()`를 실행합니다.
3. `_get_github_data()`는 `GitHubService.get_github_data()`를 통해 `GithubData`를 반환합니다.
4. `event_generator()`는 GitHub repository private 여부에 따라 `storage_visibility`를 `private` 또는 `public`으로 설정합니다.
5. `event_generator()`는 `pricing_estimator.estimate_generation_cost()`를 실행합니다.
6. `event_generator()`는 `_set_estimated_cost()`로 audit에 estimated cost를 넣습니다.
7. `event_generator()`는 `_append_stage_usage()`로 estimate stage usage를 audit에 추가합니다.
8. 이 단계에서는 SSE 이벤트를 전송하지 않고 내부 audit만 갱신합니다.

## 6. 입력 크기 제한 검사

1. `event_generator()`는 estimate 결과의 `explanation_input_tokens`를 기준으로 입력 크기를 검사합니다.
2. 입력이 `HARD_GENERATION_INPUT_TOKEN_LIMIT`보다 크면 `TOKEN_LIMIT_EXCEEDED` SSE 오류를 전송합니다.
3. 제한에 걸리지 않으면 설명 생성 단계로 넘어갑니다.

## 7. 설명 생성 단계

1. `event_generator()`는 `_timeline()`으로 audit stage를 `explanation_sent`로 변경합니다.
2. 이 단계에서는 SSE 이벤트를 전송하지 않습니다.
3. `event_generator()`는 `_timeline()`으로 audit stage를 `explanation`으로 변경합니다.
4. `event_generator()`는 설명 완성 후 `explanation` SSE 이벤트를 1회 전송합니다.
5. `event_generator()`는 `app/ai/ai_service.py`의 `OpenAIService.stream_completion()`을 실행합니다.
6. `OpenAIService.stream_completion()`은 `format_user_message()`로 user prompt를 만듭니다.
7. `OpenAIService.stream_completion()`은 `_resolve_api_key()`로 서버의 `OPENAI_API_KEY`를 결정합니다.
8. `OpenAIService.stream_completion()`은 `_build_input()`으로 Responses API input payload를 만듭니다.
9. `OpenAIService.stream_completion()`은 `_create_client()`로 OpenAI client를 생성합니다. `OPENAI_BASE_URL`이 설정되어 있으면 해당 URL을 client base URL로 사용합니다.
10. `OpenAIService.stream_completion()`은 `client.responses.create(stream=True, ...)`를 호출합니다.
11. `event_generator()`는 설명 chunk를 내부에서 모아 완성본만 전송합니다.
12. stream이 완료되면 usage future에서 설명 stage usage를 읽습니다.
13. usage가 있으면 `pricing_service.create_cost_summary()`로 actual stage cost를 만들고 audit에 추가합니다.
14. `event_generator()`는 `_extract_tagged_section(explanation_response, "explanation")`으로 `<explanation>` 태그 내부만 추출합니다.
15. 설명이 비어 있으면 공통 오류 처리 흐름으로 이동합니다.

## 8. 그래프 생성과 검증 단계

1. `event_generator()`는 `app/graph/graph_service.py`의 `build_file_tree_lookup()`을 실행합니다.
2. 이 단계에서는 graph 시작 SSE 이벤트를 전송하지 않습니다.
3. `event_generator()`는 `MAX_GRAPH_ATTEMPTS`만큼 graph planning loop를 시작합니다.
4. 각 attempt마다 `OpenAIService.generate_structured_output()`을 실행합니다.
5. `OpenAIService.generate_structured_output()`은 `text_format=DiagramGraph`를 포함해 structured output payload를 만듭니다.
6. `OpenAIService.generate_structured_output()`은 `client.responses.parse()`를 실행합니다.
7. parse 성공 시 `DiagramGraph`, raw text, usage를 반환합니다.
8. `event_generator()`는 검증에 성공한 직후 `tech_stack` SSE 이벤트로 `data.tech_stacks`를 1회 전송합니다.
9. `event_generator()`는 `graph_service.validate_diagram_graph()`를 실행합니다.
10. `validate_diagram_graph()`는 group id 중복, node id 중복, group 참조, path 존재 여부, edge 참조를 검사합니다.
11. 검증 실패 시 `format_graph_validation_feedback()`으로 feedback 문자열을 만들고 다음 attempt로 넘어갑니다.
12. 검증 성공 시 audit의 `graph`에 저장하고 Mermaid 컴파일 단계로 넘어갑니다.
13. 모든 attempt가 실패하면 `GRAPH_VALIDATION_FAILED` SSE 오류를 전송합니다.

## 9. Mermaid 컴파일과 문법 검증

1. graph 검증 성공 후 `event_generator()`는 stage를 `diagram_compiling`으로 변경하고 `tech_stack` SSE 이벤트를 전송합니다.
2. `event_generator()`는 `graph_service.compile_diagram_graph()`를 실행합니다.
3. `compile_diagram_graph()`는 group, node, edge, GitHub click URL, classDef를 Mermaid 문법으로 렌더링합니다.
4. `event_generator()`는 compiled diagram을 audit에 저장하고 검증 성공 후 `diagram` SSE 이벤트를 1회 전송합니다.
5. `event_generator()`는 `app/mermaid/mermaid_service.py`의 `validate_mermaid_syntax()`를 thread에서 실행합니다.
6. `validate_mermaid_syntax()`는 `bun scripts/validate_mermaid.mjs` subprocess를 실행합니다.
7. 검증 성공 시 최종 비용 산정 단계로 넘어갑니다.
8. 검증 실패 시 `COMPILER_VALIDATION_FAILED` SSE 오류를 전송합니다.

## 10. 최종 비용 산정과 R2 저장

1. Mermaid 검증 성공 후 `event_generator()`는 실제 usage가 모두 측정되었는지 확인합니다.
2. 모든 usage가 있으면 `pricing_service.sum_generation_usage()`로 usage를 합산합니다.
3. `event_generator()`는 `pricing_service.create_cost_summary(kind="actual")`로 최종 비용을 만듭니다.
4. 일부 usage가 없으면 estimate cost를 기반으로 approximate note를 붙입니다.
5. `event_generator()`는 `_set_final_cost()`와 `_set_success()`로 audit을 성공 상태로 변경합니다.
6. `event_generator()`는 `persist_successful_state()`를 실행합니다.
7. `persist_successful_state()`는 `DiagramStateRepository.artifact_storage_is_configured()`를 확인합니다.
8. R2 설정이 있으면 `DiagramStateRepository.save_successful_diagram_state()`를 실행합니다.
9. `save_successful_diagram_state()`는 `_slim_audit()`로 저장용 audit summary를 만듭니다.
10. `save_successful_diagram_state()`는 내부 `_R2ArtifactStore.save_successful_diagram_state()`를 실행합니다.
11. `_R2ArtifactStore.save_successful_diagram_state()`는 `_ArtifactLocator.resolve_location()`으로 bucket과 artifact key를 계산합니다.
12. `_R2ArtifactStore.save_successful_diagram_state()`는 FE 조회용 Mermaid JSON object만 저장합니다.
13. public 저장이면 `schedule_public_browse_index_update()`가 `DiagramStateRepository.upsert_public_browse_index_entry()`를 예약합니다.
14. `event_generator()`는 `status`, `session_id`만 포함한 `complete` SSE 이벤트를 전송합니다.

## 11. 공통 오류 처리 흐름

1. `event_generator()` 안에서 `_ClientDisconnectedError`가 발생하면 SSE 오류를 보내지 않고 종료합니다.
2. 일반 예외가 발생하면 `_normalize_generation_error()`를 실행합니다.
3. `_normalize_generation_error()`는 기본 OpenAI key의 billing/quota 오류인지 `_is_openai_quota_exhausted_error()`로 확인합니다.
4. 기본 OpenAI key billing/quota 오류이면 사용자 친화 메시지와 `DEFAULT_OPENAI_KEY_QUOTA_EXHAUSTED` 코드를 반환합니다.
5. 그 외 예외는 원래 메시지와 `STREAM_FAILED` 코드를 반환합니다.
6. `event_generator()`는 `_set_failure()`로 audit을 실패 상태로 만듭니다.
7. `event_generator()`는 `persist_terminal_audit()`를 호출하지만, S3 artifact는 Mermaid JSON만 유지하기 위해 latest session summary를 덧붙이지 않습니다.
8. `event_generator()`는 `status`, `session_id`만 포함한 `error` SSE 이벤트를 전송합니다.

## 12. 주요 DTO 위치

1. `app/generate/generate_dto.py`는 `GenerateRequest`, `GithubData`, `ArtifactVisibility`, API 응답 DTO를 정의합니다.
2. `app/graph/graph_dto.py`는 `DiagramGraph`, `DiagramGraphGroup`, `DiagramGraphNode`, `DiagramGraphEdge`, `GraphValidationIssue`를 정의합니다.
3. `app/ai/ai_dto.py`는 `ReasoningEffort`, `StructuredOutputModel`을 정의합니다.
4. `app/mermaid/mermaid_dto.py`는 `MermaidValidationResult`를 정의합니다.
5. `app/pricing/pricing_dto.py`는 `ModelPricing`, `GenerationTokenUsage`를 정의합니다.

## 13. 도메인별 책임 요약

1. `app/generate`는 HTTP 생성 요청, GitHub 데이터 조회, R2 persistence, generation orchestration을 담당합니다.
2. `app/ai`는 OpenAI 모델 설정과 OpenAI API 호출을 담당합니다.
3. `app/graph`는 AI가 반환한 structured graph DTO 검증과 Mermaid graph compilation을 담당합니다.
4. `app/mermaid`는 compiled Mermaid syntax validation을 담당합니다.
5. `app/pricing`은 token usage 정규화, 가격 모델 해석, 비용 요약 생성을 담당합니다.
