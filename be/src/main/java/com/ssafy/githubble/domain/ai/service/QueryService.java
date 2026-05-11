package com.ssafy.githubble.domain.ai.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.githubble.domain.ai.component.GraphRagAssistant;
import com.ssafy.githubble.domain.ai.component.QueryIntent;
import com.ssafy.githubble.domain.ai.component.RagJudgeAssistant;
import com.ssafy.githubble.domain.ai.component.RuleBasedQueryClassifier;
import com.ssafy.githubble.domain.ai.component.StreamingGraphRagAssistant;
import com.ssafy.githubble.domain.ai.component.retrieve.GraphResult;
import com.ssafy.githubble.domain.ai.component.retrieve.GraphRetriever;
import com.ssafy.githubble.domain.ai.component.retrieve.HybridRetriever;
import com.ssafy.githubble.domain.ai.component.retrieve.VectorRetriever;
import com.ssafy.githubble.domain.ai.dto.SourceRef;
import com.ssafy.githubble.domain.ai.dto.request.QueryRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.entity.AgentConversation;
import com.ssafy.githubble.domain.ai.entity.AgentMessageRole;
import com.ssafy.githubble.domain.ai.entity.QaEvalEntity;
import com.ssafy.githubble.domain.ai.repository.QaEvalRepository;
import com.ssafy.githubble.domain.github.entity.GitHubRepositoryEntity;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryRepository;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.neo4j.entity.Architecture;
import com.ssafy.githubble.neo4j.repository.ArchitectureRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import reactor.core.publisher.Flux;
import reactor.core.scheduler.Schedulers;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class QueryService {

    private final RuleBasedQueryClassifier classifier;
    private final RoutingService routingService;
    private final GraphRetriever graphRetriever;
    private final VectorRetriever vectorRetriever;
    private final HybridRetriever hybridRetriever;
    private final GraphRagAssistant assistant;
    private final StreamingGraphRagAssistant streamingAssistant;
    private final RagJudgeAssistant ragJudgeAssistant;
    private final QaEvalRepository qaEvalRepository;
    private final ArchitectureRepository architectureRepository;
    private final GitHubRepositoryRepository gitHubRepositoryRepository;
    private final ObjectMapper objectMapper;
    private final AgentConversationService conversationService;

    private static final Pattern SCORE_PATTERN = Pattern.compile("\\b(10|[1-9])\\b");

    @Value("${graphrag.context.maxTokens:6000}")
    private int maxTokens;

    @Value("${graphrag.context.maxTokensLarge:20000}")
    private int maxTokensLarge;

    private final String TEST_ANSWER = "### 1️⃣ 한눈에 보는 요약\n이 프로젝트는 **FastAPI 기반 백엔드가 전체 파이프라인을 오케스트레이션**하면서, GitHub에서 저장소 정보를 수집하고(`backend/app/services/github_service.py`), LLM(OpenAI)을 호출해 아키텍처 그래프/머메이드 결과를 생성한 뒤 검증까지 수행하는 구조입니다. 핵심은 `backend/app/main.py`의 **FastAPI Orchestrator**가 각 모듈을 연결해 “수집 → 프롬프트 구성 → LLM 호출 → 그래프 구성 → Mermaid 검증” 흐름을 완성한다는 점입니다.\n\n---\n\n### 2️⃣ 핵심 요소 (최대 3개)\n\n| 그룹 | 핵심 요소 | 위치 | 핵심 역할 |\n|------|---------|------|---------|\n| Generation Backend Core (FastAPI) | FastAPI Orchestrator | `backend/app/main.py` | 전체 요청 흐름을 조율하고 각 서비스(수집/프롬프트/생성/검증)를 연결하는 메인 엔트리포인트 |\n| Generation Backend Core (FastAPI) | Graph Structure Logic | `backend/app/services/graph_service.py` | LLM 출력과 원천 데이터를 바탕으로 최종 아키텍처 그래프 표현(예: JSON/Mermaid)을 구조화 |\n| Generation Backend Core (FastAPI) | Mermaid Validation Utility | `backend/scripts/validate_mermaid.mjs` | 생성된 Mermaid 코드의 문법/형식을 검증해 최종 산출물 품질을 보장 |\n\n---\n\n### 3️⃣ 핵심 흐름 (최대 3개)\n\n| 핵심 흐름 | 설명 |\n|---------|------|\n| FastAPI Orchestrator -- Fetch Raw Data --> GitHub Data Fetching | `backend/app/main.py`가 `backend/app/services/github_service.py`를 통해 GitHub API에서 메타데이터/파일 트리/README 등을 수집 |\n| FastAPI Orchestrator -- Contextual Prompting --> Prompt Generation Logic -- Instructions & Context --> AI Service Orchestration -- LLM API Call --> AI Model Provider (OpenAI) | 수집된 정보를 바탕으로 `backend/app/prompts.py`에서 프롬프트를 구성하고, `backend/app/services/openai_service.py`가 OpenAI 호출을 수행 |\n| AI Model Provider (OpenAI) -- Raw Output Data --> Graph Structure Logic -- Code Validation --> Mermaid Validation Utility -- Validated Code --> FastAPI Orchestrator | LLM 결과를 `backend/app/services/graph_service.py`가 그래프 형태로 정리한 뒤 `backend/scripts/validate_mermaid.mjs`로 Mermaid를 검증하고, 검증된 결과를 오케스트레이터로 반환 |\n\n";

    public QueryResponse answerWithConversation(Long appuserId, UUID conversationUuid, QueryRequest request, boolean testMode) {
        AgentConversation conversation = conversationService.getOrCreateForQuery(
                appuserId,
                conversationUuid,
                request.getRepoId(),
                request.getQuestion()
        );
        conversationService.saveMessage(conversation, AgentMessageRole.USER, request.getQuestion(), null);

        String resolvedArchId = resolveArchId(request.getArchId(), conversation.getRepoId());
        QueryIntent intent = routingService.classify(request.getQuestion());
        log.info("Query intent={} archId={} question='{}'", intent, resolvedArchId, request.getQuestion());

        ContextResult ctx = buildContext(intent, resolvedArchId, request.getQuestion());
        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");
        conversationService.saveMessage(conversation, AgentMessageRole.SYSTEM,
                buildSystemMessage(resolvedArchId, intent, truncated, wrappedContext), null);

        String answer = TEST_ANSWER;
        try {
            if (!testMode) {
                answer = assistant.ask(wrappedContext, request.getQuestion());
            }
            conversationService.saveMessage(conversation, AgentMessageRole.ASSISTANT, answer, null);
        } catch (RuntimeException e) {
            String fallback = "답변 생성 중 오류가 발생했습니다.";
            conversationService.saveMessage(conversation, AgentMessageRole.ASSISTANT, fallback, e.getMessage());
            throw e;
        }

        return QueryResponse.builder()
                .answer(answer)
                .intent(intent)
                .sources(ctx.sources())
                .truncated(truncated)
                .resolvedArchId(resolvedArchId.equals(request.getArchId()) ? null : resolvedArchId)
                .conversationId(conversation.getConversationId())
                .conversationUuid(conversation.getConversationUuid())
                .build();
    }

    public QueryResponse answer(String question, String archId, boolean testMode) {
        String resolvedArchId = resolveArchId(archId);
        QueryIntent intent = routingService.classify(question);
        log.info("Query intent={} archId={} question='{}'", intent, resolvedArchId, question);

        ContextResult ctx = buildContext(intent, resolvedArchId, question);

        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");
        log.info("Context 조립 완료: intent={}, archId={}, contextChars={}, truncated={}, sources={}",
                intent, resolvedArchId, ctx.rawContext().length(), truncated, ctx.sources().size());

        String answer = TEST_ANSWER;
        if (!testMode) {
            answer = assistant.ask(wrappedContext, question);
        }

        return QueryResponse.builder()
                .answer(answer)
                .intent(intent)
                .sources(ctx.sources())
                .truncated(truncated)
                .resolvedArchId(resolvedArchId.equals(archId) ? null : resolvedArchId)
                .build();
    }

    public QueryIntent route(String question) {
        return routingService.classify(question);
    }

    public QueryResponse answerVector(String question, String archId) {
        String resolvedArchId = resolveArchId(archId);

        QueryIntent intent = QueryIntent.FALLBACK;

        ContextResult ctx = buildContext(intent, resolvedArchId, question);

        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");
        log.info("Context 조립 완료: intent={}, archId={}, contextChars={}, truncated={}, sources={}",
                intent, resolvedArchId, ctx.rawContext().length(), truncated, ctx.sources().size());

        String answer = assistant.ask(wrappedContext, question);

        return QueryResponse.builder()
                .answer(answer)
                .intent(intent)
                .sources(ctx.sources())
                .truncated(truncated)
                .resolvedArchId(resolvedArchId.equals(archId) ? null : resolvedArchId)
                .build();
    }

    public QueryResponse retrieve(String question, String archId) {
        String resolvedArchId = resolveArchId(archId);
        QueryIntent intent = classifier.classify(question);
        log.info("Query intent={} archId={} question='{}'", intent, resolvedArchId, question);

        ContextResult ctx = buildContext(intent, resolvedArchId, question);

        return QueryResponse.builder()
                .answer(ctx.rawContext())
                .intent(intent)
                .sources(ctx.sources())
                .truncated(false)
                .resolvedArchId(resolvedArchId.equals(archId) ? null : resolvedArchId)
                .build();
    }

    public Flux<ServerSentEvent<String>> answerFluxWithConversation(Long appuserId, UUID conversationUuid, QueryRequest request) {
        AgentConversation conversation = conversationService.getOrCreateForQuery(
                appuserId,
                conversationUuid,
                request.getRepoId(),
                request.getQuestion()
        );
        conversationService.saveMessage(conversation, AgentMessageRole.USER, request.getQuestion(), null);

        String resolvedArchId = resolveArchId(request.getArchId(), conversation.getRepoId());
        QueryIntent intent = routingService.classify(request.getQuestion());
        log.info("SSE Query intent={} archId={} question='{}'", intent, resolvedArchId, request.getQuestion());

        ContextResult ctx = buildContext(intent, resolvedArchId, request.getQuestion());
        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");
        conversationService.saveMessage(conversation, AgentMessageRole.SYSTEM,
                buildSystemMessage(resolvedArchId, intent, truncated, wrappedContext), null);

        StringBuilder answerBuffer = new StringBuilder();
        return Flux.<ServerSentEvent<String>>create(sink ->
            streamingAssistant.askStream(wrappedContext, request.getQuestion())
                .onPartialResponse(token -> {
                    if (!sink.isCancelled()) {
                        answerBuffer.append(token);
                        sink.next(toApiResultEvent("token", Map.of("type", "token", "content", token)));
                    }
                })
                .onCompleteResponse(response -> {
                    if (!sink.isCancelled()) {
                        conversationService.saveMessage(conversation, AgentMessageRole.ASSISTANT, answerBuffer.toString(), null);
                        Map<String, Object> data = new LinkedHashMap<>();
                        data.put("type", "done");
                        data.put("conversationUuid", conversation.getConversationUuid());
                        data.put("intent", intent.name());
                        data.put("sources", ctx.sources());
                        data.put("truncated", truncated);
                        sink.next(toApiResultEvent("done", data));
                        sink.complete();
                    }
                })
                .onError(throwable -> {
                    log.error("SSE 스트리밍 오류", throwable);
                    if (!sink.isCancelled()) {
                        String fallback = answerBuffer.isEmpty()
                                ? "답변 생성 중 오류가 발생했습니다."
                                : answerBuffer + "\n\n[ERROR] 답변 생성 중 오류가 발생했습니다.";
                        conversationService.saveMessage(conversation, AgentMessageRole.ASSISTANT,
                                fallback, throwable.getMessage());
                        sink.next(toApiResultErrorEvent(throwable.getMessage()));
                        sink.complete();
                    }
                })
                .start()
        ).subscribeOn(Schedulers.boundedElastic());
    }

    public Flux<ServerSentEvent<String>> answerFlux(String question, String archId) {
        String resolvedArchId = resolveArchId(archId);
        QueryIntent intent = routingService.classify(question);
        log.info("SSE Query intent={} archId={} question='{}'", intent, resolvedArchId, question);

        ContextResult ctx = buildContext(intent, resolvedArchId, question);
        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");

        return Flux.<ServerSentEvent<String>>create(sink ->
            streamingAssistant.askStream(wrappedContext, question)
                .onPartialResponse(token -> {
                    if (!sink.isCancelled()) {
                        sink.next(toTokenEvent(token));
                    }
                })
                .onCompleteResponse(response -> {
                    if (!sink.isCancelled()) {
                        sink.next(toDoneEvent(intent, ctx.sources(), truncated));
                        sink.complete();
                    }
                })
                .onError(throwable -> {
                    log.error("SSE 스트리밍 오류", throwable);
                    if (!sink.isCancelled()) {
                        sink.next(toErrorEvent());
                        sink.complete();
                    }
                })
                .start()
        ).subscribeOn(Schedulers.boundedElastic());
    }

    private String buildSystemMessage(String resolvedArchId, QueryIntent intent, boolean truncated, String wrappedContext) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("resolvedArchId", resolvedArchId);
            payload.put("intent", intent.name());
            payload.put("truncated", truncated);
            payload.put("context", wrappedContext);
            return objectMapper.writeValueAsString(payload);
        } catch (JsonProcessingException e) {
            return "resolvedArchId=" + resolvedArchId + ", intent=" + intent.name() + ", truncated=" + truncated;
        }
    }

    private ServerSentEvent<String> toApiResultEvent(String eventName, Object data) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("status", SuccessCode.SUCCESS.name());
            payload.put("message", SuccessCode.SUCCESS.getMessage());
            payload.put("data", data);
            return ServerSentEvent.<String>builder()
                    .event(eventName)
                    .data(objectMapper.writeValueAsString(payload))
                    .build();
        } catch (JsonProcessingException e) {
            return ServerSentEvent.<String>builder()
                    .event(eventName)
                    .data("{\"status\":\"SUCCESS\",\"message\":\"요청이 성공했습니다.\",\"data\":null}")
                    .build();
        }
    }

    private ServerSentEvent<String> toApiResultErrorEvent(String errorMessage) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("status", ErrorCode.INTERNAL_SERVER_ERROR.name());
            payload.put("message", errorMessage != null ? errorMessage : ErrorCode.INTERNAL_SERVER_ERROR.getMessage());
            payload.put("data", Map.of("type", "error"));
            return ServerSentEvent.<String>builder()
                    .event("error")
                    .data(objectMapper.writeValueAsString(payload))
                    .build();
        } catch (JsonProcessingException e) {
            return ServerSentEvent.<String>builder()
                    .event("error")
                    .data("{\"status\":\"INTERNAL_SERVER_ERROR\",\"message\":\"서버 내부 오류가 발생했습니다.\",\"data\":null}")
                    .build();
        }
    }

    private ServerSentEvent<String> toTokenEvent(String token) {
        try {
            return ServerSentEvent.<String>builder()
                    .data(objectMapper.writeValueAsString(Map.of("type", "token", "content", token)))
                    .build();
        } catch (JsonProcessingException e) {
            return ServerSentEvent.<String>builder()
                    .data("{\"type\":\"token\",\"content\":\"\"}")
                    .build();
        }
    }

    private ServerSentEvent<String> toDoneEvent(QueryIntent intent, List<SourceRef> sources, boolean truncated) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("type", "done");
            payload.put("intent", intent.name());
            payload.put("sources", sources);
            payload.put("truncated", truncated);
            return ServerSentEvent.<String>builder()
                    .data(objectMapper.writeValueAsString(payload))
                    .build();
        } catch (JsonProcessingException e) {
            return ServerSentEvent.<String>builder()
                    .data("{\"type\":\"done\"}")
                    .build();
        }
    }

    private ServerSentEvent<String> toErrorEvent() {
        return ServerSentEvent.<String>builder()
                .data("{\"type\":\"error\",\"message\":\"서버 오류가 발생했습니다\"}")
                .build();
    }

    // ── archId 해석 ──────────────────────────────────────────────────────────

    String resolveArchId(String archId) {
        if (archId != null && !archId.isBlank()) {
            return archId;
        }
        List<?> all = architectureRepository.findAll();
        if (all.size() == 1) {
            String resolved = ((Architecture) all.get(0)).getId();
            log.info("archId 생략 → 자동 채택: {}", resolved);
            return resolved;
        }
        if (all.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "{\"error\":{\"code\":\"ARCHID_REQUIRED\",\"message\":\"적재된 아키텍처가 없습니다.\"}}");
        }
        List<String> ids = all.stream()
                .map(a -> ((Architecture) a).getId())
                .toList();
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "{\"error\":{\"code\":\"ARCHID_REQUIRED\",\"availableArchIds\":" + ids + "}}");
    }

    private String resolveArchId(String archId, Long repoId) {
        if (repoId == null) {
            return resolveArchId(archId);
        }
        GitHubRepositoryEntity repository = gitHubRepositoryRepository.findById(repoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "{\"error\":{\"code\":\"REPO_NOT_FOUND\",\"message\":\"저장소를 찾을 수 없습니다.\"}}"));
        return repository.getOwnerLogin() + "__" + repository.getRepoName();
    }

    // ── Intent 라우팅 & 컨텍스트 조립 ────────────────────────────────────────

    private ContextResult buildContext(QueryIntent intent, String archId, String question) {
        return switch (intent) {
            case NODE_DESCRIBE, EDGE_DESCRIBE, NODE_LIST, GROUP_DESCRIBE, ARCH_COUNTS, GROUP_NODE_COUNT -> {
                List<GraphResult> hits = graphRetriever.graphRetrieve(intent, archId, question);
                yield buildFromGraphHits(hits);
            }

            case HUB_NODES -> {
                List<GraphResult> hits = graphRetriever.graphRetrieve(intent, archId, question);
                yield buildHubFromGraphHits(hits);
            }

            case FALLBACK -> {
                List<GraphResult> combined = new ArrayList<>();
                combined.addAll(vectorRetriever.findSimilarEdges(archId, question));
                combined.addAll(vectorRetriever.findSimilarNodes(archId, question));
                yield buildFromGraphHits(combined);
            }
        };
    }

    // ── 헬퍼 ─────────────────────────────────────────────────────────────────

    private ContextResult buildFromGraphHits(List<GraphResult> hits) {
        Map<String, Map<String, Object>> nodeMap = new LinkedHashMap<>();
        List<Map<String, Object>> edges = new ArrayList<>();
        List<Map<String, Object>> groups = new ArrayList<>();
        List<Map<String, Object>> counts = new ArrayList<>();
        List<SourceRef> sources = new ArrayList<>();

        for (GraphResult hit : hits) {
            if (hit instanceof GraphResult.NodeResult node) {
                nodeMap.putIfAbsent(node.nodeId(), new LinkedHashMap<>(Map.of(
                        "nodeId",      node.nodeId(),
                        "type",        node.nodeType() != null ? node.nodeType() : "",
                        "label",       node.label(),
                        "description", truncateDescription(node.description()),
                        "path",        node.path() != null ? node.path() : ""
                )));
                sources.add(new SourceRef("node", node.nodeId(), node.label(),
                        truncateDescription(node.description())));
            } else if (hit instanceof GraphResult.EdgeResult edge) {
                Map<String, Object> edgeMap = new LinkedHashMap<>();
                edgeMap.put("edgeId",      edge.id());
                edgeMap.put("fromNodeId",  edge.fromNodeId());
                edgeMap.put("label",       edge.label());
                edgeMap.put("toNodeId",    edge.toNodeId());
                edgeMap.put("description", edge.description());
                edges.add(edgeMap);
                sources.add(new SourceRef("edge", edge.id(), edge.label(),
                        truncateDescription(edge.description())));
            } else if (hit instanceof GraphResult.GroupResult group) {
                Map<String, Object> groupMap = new LinkedHashMap<>();
                groupMap.put("id",          group.groupId());
                groupMap.put("label",       group.label());
                groupMap.put("description", truncateDescription(group.description()));
                groups.add(groupMap);
                sources.add(new SourceRef("group", group.groupId(), group.label(),
                        truncateDescription(group.description())));
            } else if (hit instanceof GraphResult.CountResult countResult) {
                Map<String, Object> countMap = new LinkedHashMap<>();
                countMap.put("type",  countResult.countType());
                countMap.put("value", countResult.count());
                if (countResult.refId() != null)  countMap.put("refId", countResult.refId());
                if (countResult.label() != null)  countMap.put("label", countResult.label());
                counts.add(countMap);
            }
        }

        Map<String, Object> graph = new LinkedHashMap<>();
        graph.put("nodes", new ArrayList<>(nodeMap.values()));
        graph.put("edges", edges);
        if (!groups.isEmpty()) {
            graph.put("groups", groups);
        }
        if (!counts.isEmpty()) {
            graph.put("counts", counts);
        }

        String rawContext;
        try {
            rawContext = objectMapper.writeValueAsString(Map.of("graph", graph));
        } catch (JsonProcessingException e) {
            log.warn("JSON 직렬화 실패", e);
            rawContext = "";
        }
        return new ContextResult(rawContext, sources);
    }

    private ContextResult buildHubFromGraphHits(List<GraphResult> hits) {
        Map<String, Map<String, Object>> nodeMap = new LinkedHashMap<>();
        List<Map<String, Object>> edges = new ArrayList<>();
        List<Map<String, Object>> groups = new ArrayList<>();
        List<SourceRef> sources = new ArrayList<>();

        for (GraphResult hit : hits) {
            if (hit instanceof GraphResult.NodeResult node) {
                nodeMap.putIfAbsent(node.nodeId(), new LinkedHashMap<>(Map.of(
                        "nodeId",      node.nodeId(),
                        "type",        node.nodeType() != null ? node.nodeType() : "",
                        "label",       node.label(),
                        "description", truncateDescription(node.description()),
                        "degree",      (int) node.degree(),
                        "path",        node.path() != null ? node.path() : "",
                        "groupId",     node.groupId() != null ? node.groupId() : "",
                        "hub",         node.hub()
                )));
                sources.add(new SourceRef("node", node.nodeId(), node.label(),
                        truncateDescription(node.description())));
            } else if (hit instanceof GraphResult.EdgeResult edge) {
                Map<String, Object> edgeMap = new LinkedHashMap<>();
                edgeMap.put("edgeId",      edge.id());
                edgeMap.put("fromNodeId",  edge.fromNodeId());
                edgeMap.put("label",       edge.label());
                edgeMap.put("toNodeId",    edge.toNodeId());
                edgeMap.put("description", edge.description());
                edges.add(edgeMap);
                sources.add(new SourceRef("edge", edge.id(), edge.label(),
                        truncateDescription(edge.description())));
            } else if (hit instanceof GraphResult.GroupResult group) {
                Map<String, Object> groupMap = new LinkedHashMap<>();
                groupMap.put("id",          group.groupId());
                groupMap.put("label",       group.label());
                groupMap.put("description", truncateDescription(group.description()));
                groups.add(groupMap);
                sources.add(new SourceRef("group", group.groupId(), group.label(),
                        truncateDescription(group.description())));
            }
        }

        Map<String, Object> graph = new LinkedHashMap<>();
        graph.put("nodes",  new ArrayList<>(nodeMap.values()));
        graph.put("edges",  edges);
        graph.put("groups", groups);

        String rawContext;
        try {
            rawContext = objectMapper.writeValueAsString(Map.of("graph", graph));
        } catch (JsonProcessingException e) {
            log.warn("JSON 직렬화 실패", e);
            rawContext = "";
        }
        return new ContextResult(rawContext, sources);
    }

    private String wrapAndTruncate(String rawContext, int tokenLimit) {
        // 단순 문자 수 근사: 4문자 ≈ 1 토큰
        int charLimit = tokenLimit * 4;
        String body = rawContext;
        boolean truncated = false;
        if (body.length() > charLimit) {
            body = body.substring(0, charLimit);
            truncated = true;
        }
        // <context> 래핑은 시스템 프롬프트 템플릿({{context}})이 담당하므로 여기선 raw content만 반환
        return truncated ? body + "\n[TRUNCATED]" : body;
    }

    private String truncateDescription(String text) {
        if (text == null) return "";
        return text.length() > 2000 ? text.substring(0, 2000) : text;
    }

    private int estimateTokens(String text) {
        return text == null ? 0 : text.length() / 4;
    }

    private boolean isLargeIntent(QueryIntent intent) {
//        return intent == QueryIntent.HUB_NODES
//                || intent == QueryIntent.FLOW_TRACE;
        return false;
    }

    private record ContextResult(String rawContext, List<SourceRef> sources) {}

    // ── LLM-as-a-Judge ───────────────────────────────────────────────────────

    @Transactional
    public void evalAndSave(String question, String archId) {
        try {
            String resolvedArchId = resolveArchId(archId);

            QueryIntent graphIntent = routingService.classify(question);
            String graphContext = buildContext(graphIntent, resolvedArchId, question).rawContext();
            String vectorContext = buildContext(QueryIntent.FALLBACK, resolvedArchId, question).rawContext();

            String rawGraph = ragJudgeAssistant.judge(question, graphContext);
            String rawVector = ragJudgeAssistant.judge(question, vectorContext);

            Integer graphScore = parseScore(rawGraph);
            Integer vectorScore = parseScore(rawVector);
            if (graphScore < 1) {
                log.warn("graph RAG judge 점수 파싱 실패 - raw='{}'", rawGraph);
                graphScore = null;
            }
            if (vectorScore < 1) {
                log.warn("vector RAG judge 점수 파싱 실패 - raw='{}'", rawVector);
                vectorScore = null;
            }
            qaEvalRepository.save(
                    QaEvalEntity.builder()
                            .archId(resolvedArchId)
                            .question(question)
                            .graphScore(graphScore)
                            .vectorScore(vectorScore)
                            .build()
            );
            log.info("QA eval 저장 완료: archId={}, graphScore={}, vectorScore={}", resolvedArchId, graphScore, vectorScore);
        } catch (Exception e) {
            log.warn("QA eval 저장 실패: {}", e.getMessage());
        }
    }

    private int parseScore(String raw) {
        if (raw == null || raw.isBlank()) return -1;
        Matcher matcher = SCORE_PATTERN.matcher(raw.strip());
        if (matcher.find()) {
            return Integer.parseInt(matcher.group());
        }
        return -1;
    }
}
