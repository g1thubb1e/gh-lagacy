# Source Tool Subagent 구현 계획

## 최종 아키텍처 결정

| 항목 | 결정 | 근거 |
|------|------|------|
| 소스 조회 판단 방식 | LangChain4j Tool Use (LLM이 직접 판단) | OrchestratorAssistant 추가 LLM 호출 불필요 |
| 파일 조회 방식 | `GitHubRepositoryParseService.getFileContent` 위임 | 캐시·검증 로직 재사용, 토큰 직접 관리 불필요 |
| appuserId 전달 | QueryController → answerFlux → SourceTool 생성자 | AuthFilter가 항상 주입 (인증 실패 시 401 반환) → null 불가 |
| Tool 파라미터 설계 | LLM: `path`, `question` / 생성자 주입: `appuserId`, `owner`, `repo`, service | LLM은 RAG context에서 아는 값만 제공 |
| Tool 인스턴스 | per-request 생성 | owner/repo가 요청마다 다름 |
| 침묵 구간 UX | 허용 | 기존 스트리밍 시작 전 로딩이 이미 존재 |

---

## 목표 파이프라인

```
1. 사용자 질의 + RAG 컨텍스트 → StreamingGraphRagAssistant (per-request, SourceTool 장착)
2. LLM이 소스 조회 필요 여부 판단
   - 필요 시: @Tool("analyzeSource") 호출 → path, question 파라미터 제공
3. LangChain4j가 SourceTool.analyzeSource(path, question) 자동 실행
   - 내부: gitHubRepositoryParseService.getFileContent(appuserId, owner, repo, path, null)
   - 내부: SourceAnalysisAssistant로 소스 분석
4. Tool 결과가 대화 히스토리에 자동 추가 (LangChain4j 처리)
5. 보강된 컨텍스트로 LLM이 최종 스트리밍 답변 생성
```

---

## 구현 구성요소

### 1. `SourceTool` (새 클래스)
- 위치: `domain/ai/component/SourceTool.java`
- LangChain4j `@Tool` 메서드를 포함하는 일반 클래스 (Spring 빈 아님)
- per-request 생성: `new SourceTool(appuserId, owner, repo, gitHubRepositoryParseService, sourceAnalysisAssistant)`

```java
public class SourceTool {
    private final Long appuserId;
    private final String owner;
    private final String repo;
    private final GitHubRepositoryParseService gitHubRepositoryParseService;
    private final SourceAnalysisAssistant sourceAnalysisAssistant;

    @Tool("저장소의 소스 파일을 분석하여 질문에 답변한다")
    public String analyzeSource(String path, String question) {
        // BusinessException(UNAUTHORIZED)은 catch하지 않고 전파
        // (GithubAccessTokenProvider가 appuserId==null 시 이미 던짐)
        GitHubFileContentResponse file =
            gitHubRepositoryParseService.getFileContent(appuserId, owner, repo, path, null);

        // 파일 조회 성공 후 콘텐츠 사용 불가(바이너리·너무 큰 파일 등)는 조용히 처리
        if (!file.contentAvailable()) return "";
        return sourceAnalysisAssistant.analyze(path, file.content(), question);
    }
}
```

### 2. `SourceAnalysisAssistant` (새 인터페이스)
- 위치: `domain/ai/component/SourceAnalysisAssistant.java`
- LangChain4j `@AiService`, 비스트리밍
- 시스템 프롬프트: `prompts/source-analysis-system.txt`
- 입력: `{{sourcePath}}`, `{{sourceContent}}`, `{{question}}`
- 출력: 소스 분석 결과 텍스트 (한국어, 최종 답변 LLM 컨텍스트에 삽입될 내용)

### 3. `AssistantConfig` 수정
- `SourceAnalysisAssistant` 빈 등록 (chatLanguageModel 사용)
- `streamingGraphRagAssistant()` 빈 **제거** — per-request 생성으로 전환

### 4. `QueryService` 수정
- `streamingAssistant` 필드 제거, `streamingChatModel` + `gitHubRepositoryParseService` + `sourceAnalysisAssistant` 주입
- `answerFlux` 시그니처에 `Long appuserId` 파라미터 추가
- archId(`username__repo`)에서 `__` 기준으로 owner/repo 분리 후 SourceTool 생성

```java
// answerFlux 내부
String[] parts = resolvedArchId.split("__", 2);
String owner = parts[0], repo = parts.length > 1 ? parts[1] : "";

SourceTool sourceTool = new SourceTool(appuserId, owner, repo,
        gitHubRepositoryParseService, sourceAnalysisAssistant);

StreamingGraphRagAssistant requestAssistant = AiServices.builder(StreamingGraphRagAssistant.class)
        .streamingChatModel(streamingChatModel)
        .tools(sourceTool)
        .build();
```

### 5. `QueryController` 수정
- `/chat` 엔드포인트에서 `appuserId` 추출 후 `answerFlux`에 전달

```java
@PostMapping(value = "/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
public Flux<ServerSentEvent<String>> query(
        HttpServletRequest httpServletRequest,
        @Valid @RequestBody QueryRequest request) {
    Long appuserId = (Long) httpServletRequest.getAttribute("appuserId"); // AuthFilter 보장 → non-null
    return queryService.answerFlux(request.question(), request.archId(), false, appuserId);
}
```

### 6. 프롬프트 파일 수정/추가

| 파일 | 변경 내용 |
|------|---------|
| `prompts/source-analysis-system.txt` | 신규: 소스 분석 서브에이전트 프롬프트 |
| `prompts/graphrag-system.txt` | tool 호출 판단 기준 추가: path가 있는 노드 + 코드 구현 세부사항 질의 시에만 호출 |

---

## 파일별 변경 목록

| 파일 | 변경 종류 |
|------|---------|
| `component/SourceTool.java` | 신규 |
| `component/SourceAnalysisAssistant.java` | 신규 |
| `prompts/source-analysis-system.txt` | 신규 |
| `config/AssistantConfig.java` | 수정 (SourceAnalysisAssistant 빈 추가, streamingGraphRagAssistant 빈 제거) |
| `service/QueryService.java` | 수정 (answerFlux 시그니처 변경, per-request 어시스턴트 생성) |
| `controller/QueryController.java` | 수정 (appuserId 추출 후 answerFlux 전달) |
| `prompts/graphrag-system.txt` | 수정 (tool 호출 판단 기준 추가) |

---

## 작업 순서

1. `prompts/source-analysis-system.txt` 작성
2. `SourceAnalysisAssistant` 인터페이스 작성
3. `AssistantConfig`에 `SourceAnalysisAssistant` 빈 등록, `streamingGraphRagAssistant` 빈 제거
4. `SourceTool` 클래스 작성
5. `prompts/graphrag-system.txt` tool 호출 판단 기준 추가
6. `QueryService.answerFlux` 수정 (appuserId 파라미터 추가, per-request 어시스턴트 생성)
7. `QueryController.query` 수정 (appuserId 추출 및 전달)

---

## 주요 제약사항

- `appuserId`는 AuthFilter가 보장 → `/v1/agent`도 인증 필수, null 전달 불가
- 파일 없음·바이너리·너무 큰 파일(`contentAvailable == false`) → 빈 문자열 반환 (graceful degradation)
- `BusinessException` 외 예기치 않은 예외도 `analyzeSource`에서 전파 (조용히 삼키지 않음)
- archId에 `__`가 없거나 형식이 다른 경우 SourceTool 생성 없이 기존 방식 fallback
- Tool 호출은 LLM 판단에 위임하되, `graphrag-system.txt`에 호출 조건 명시하여 불필요한 소스 조회 최소화
- `AiServices.build()`는 경량 프록시 생성이므로 per-request 비용 무시 가능