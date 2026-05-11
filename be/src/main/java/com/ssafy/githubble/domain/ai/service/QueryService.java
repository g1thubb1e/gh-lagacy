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
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.entity.QaEvalEntity;
import com.ssafy.githubble.domain.ai.repository.QaEvalRepository;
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

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicBoolean;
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
    private final ObjectMapper objectMapper;

    private static final Pattern SCORE_PATTERN = Pattern.compile("\\b(10|[1-9])\\b");
    private static final Pattern NODE_META_PATTERN = Pattern.compile(
            "\\s*<node-meta>\\s*(\\{.*?\\})\\s*</node-meta>\\s*$", Pattern.DOTALL);

    @Value("${graphrag.context.maxTokens:6000}")
    private int maxTokens;

    @Value("${graphrag.context.maxTokensLarge:20000}")
    private int maxTokensLarge;

    private final String TEST_ANSWER = """
            ### AI Agent 답변
            이 프로젝트는 **FastAPI Orchestrator**가 전체 파이프라인을 관장하면서, GitHub에서 저장소 데이터를 수집하고(**GitHub Data Fetching**), 이를 바탕으로 프롬프트를 구성해(**Prompt Generation Logic**) 외부 LLM(**AI Model Provider (OpenAI)**)에 요청하는 구조입니다. LLM의 결과는 **Graph Structure Logic**에서 아키텍처 그래프 형태로 정리되고, 최종 Mermaid 산출물은 **Mermaid Validation Utility**로 문법 검증을 거쳐 다시 오케스트레이터로 반환됩니다. 즉 “수집 → 프롬프트 구성 → LLM 호출 → 그래프/코드 구조화 → Mermaid 검증”의 생산 파이프라인이 핵심입니다.
            
            ---
            
            ### 1️⃣ 핵심 요소 (최대 3개)
            | 그룹 | 핵심 요소 | 위치 | 핵심 역할 |
            |------|---------|------|---------|
            | Generation Backend Core (FastAPI) | FastAPI Orchestrator | `backend/app/main.py` | 전체 생성 파이프라인의 진입점이자 데이터 수집·LLM 호출·검증 흐름을 총괄 |
            | External Services & Data Sources | AI Model Provider (OpenAI) | `` | 복잡한 해석/생성을 수행하는 외부 LLM 엔진 |
            | Generation Backend Core (FastAPI) | Mermaid Validation Utility | `backend/scripts/validate_mermaid.mjs` | 생성된 Mermaid 코드의 문법 유효성을 검증해 최종 출력 품질을 보장 |
            
            ### 2️⃣ 핵심 흐름 (최대 3개)
            | 핵심 흐름 | 설명 |
            |---------|------|
            | [FastAPI Orchestrator] --Fetch Raw Data--> [GitHub Data Fetching] | GitHub API로부터 저장소 메타데이터/트리/README 등 원천 데이터를 수집 |
            | [FastAPI Orchestrator] --Contextual Prompting--> [Prompt Generation Logic] | 수집된 데이터를 기반으로 LLM에 보낼 지시문/컨텍스트를 구성 |
            | [Graph Structure Logic] --Code Validation--> [Mermaid Validation Utility] | 생성된 Mermaid 산출물을 검증 단계로 보내 문법 오류를 제거/차단 |

            <node-meta>
            {"topNode":"fastapi_orchestrator","keyNodes":["fastapi_orchestrator","ai_model_provider","mermaid_validation_utility"]}
            </node-meta>
            """;

    public QueryResponse answer(String question, String archId, boolean testMode) {
        String resolvedArchId = resolveArchId(archId);
        QueryIntent intent = routingService.classify(question);
        log.info("Query intent={} archId={} question='{}'", intent, resolvedArchId, question);

        ContextResult ctx = buildContext(intent, resolvedArchId, question);

        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");
        log.info("Context 조립 완료: intent={}, archId={}, contextChars={}, truncated={}",
                intent, resolvedArchId, ctx.rawContext().length(), truncated);

        String rawAnswer = testMode ? TEST_ANSWER : assistant.ask(wrappedContext, question);
        NodeMetaResult meta = extractNodeMeta(rawAnswer);

        return QueryResponse.builder()
                .answer(meta.answer())
                .intent(intent)
                .topNode(meta.topNode())
                .keyNodes(meta.keyNodes())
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
        log.info("Query intent={} archId={} question='{}'", intent, resolvedArchId, question);

        ContextResult ctx = buildContext(intent, resolvedArchId, question);

        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");
        log.info("Context 조립 완료: intent={}, archId={}, contextChars={}, truncated={}",
                intent, resolvedArchId, ctx.rawContext().length(), truncated);

        String rawAnswer = assistant.ask(wrappedContext, question);
        NodeMetaResult meta = extractNodeMeta(rawAnswer);

        return QueryResponse.builder()
                .answer(meta.answer())
                .intent(intent)
                .topNode(meta.topNode())
                .keyNodes(meta.keyNodes())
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
                .topNode(null)
                .keyNodes(List.of())
                .truncated(false)
                .resolvedArchId(resolvedArchId.equals(archId) ? null : resolvedArchId)
                .build();
    }

    public Flux<ServerSentEvent<String>> answerFlux(String question, String archId, boolean testMode) {
        String resolvedArchId = resolveArchId(archId);

        QueryIntent intent = testMode ? QueryIntent.FALLBACK : routingService.classify(question);
        log.info("SSE Query intent={} archId={} question='{}'", intent, resolvedArchId, question);

        ContextResult ctx = buildContext(intent, resolvedArchId, question);
        int tokenBudget = isLargeIntent(intent) ? maxTokensLarge : maxTokens;
        String wrappedContext = wrapAndTruncate(ctx.rawContext(), tokenBudget);
        boolean truncated = wrappedContext.endsWith("[TRUNCATED]");

        if (testMode) {
            NodeMetaResult testMeta = extractNodeMeta(TEST_ANSWER);
            List<String> chunks = new ArrayList<>();
            for (int i = 0; i < testMeta.answer().length(); i += 4) {
                chunks.add(testMeta.answer().substring(i, Math.min(i + 4, testMeta.answer().length())));
            }
            return Flux.fromIterable(chunks)
                    .map(this::toTokenEvent)
                    .delayElements(Duration.ofMillis(20))
                    .concatWith(Flux.just(toDoneEvent(intent, testMeta.topNode(), testMeta.keyNodes(), truncated)));
        }

        StringBuilder accumulated = new StringBuilder();
        AtomicBoolean suppressing = new AtomicBoolean(false);

        return Flux.<ServerSentEvent<String>>create(sink ->
            streamingAssistant.askStream(wrappedContext, question)
                .onPartialResponse(token -> {
                    if (!sink.isCancelled()) {
                        int prevLen = accumulated.length();
                        accumulated.append(token);
                        if (!suppressing.get()) {
                            int metaStart = accumulated.indexOf("<node-meta>");
                            if (metaStart < 0) {
                                sink.next(toTokenEvent(token));
                            } else {
                                suppressing.set(true);
                                String prefix = accumulated.substring(prevLen, metaStart).stripTrailing();
                                if (!prefix.isEmpty()) {
                                    sink.next(toTokenEvent(prefix));
                                }
                            }
                        }
                    }
                })
                .onCompleteResponse(response -> {
                    if (!sink.isCancelled()) {
                        NodeMetaResult meta = extractNodeMeta(accumulated.toString());
                        sink.next(toDoneEvent(intent, meta.topNode(), meta.keyNodes(), truncated));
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

    private ServerSentEvent<String> toDoneEvent(QueryIntent intent, String topNode, List<String> keyNodes, boolean truncated) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("type", "done");
            payload.put("intent", intent.name());
            payload.put("topNode", topNode);
            payload.put("keyNodes", keyNodes != null ? keyNodes : List.of());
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

    private record NodeMetaResult(String answer, String topNode, List<String> keyNodes) {}

    @SuppressWarnings("unchecked")
    private NodeMetaResult extractNodeMeta(String raw) {
        Matcher m = NODE_META_PATTERN.matcher(raw);
        if (!m.find()) {
            return new NodeMetaResult(raw, null, List.of());
        }
        String cleanAnswer = raw.substring(0, m.start()).stripTrailing();
        try {
            Map<String, Object> map = objectMapper.readValue(m.group(1), Map.class);
            String topNode = (String) map.get("topNode");
            List<String> keyNodes = (List<String>) map.getOrDefault("keyNodes", List.of());
            return new NodeMetaResult(cleanAnswer, topNode, keyNodes);
        } catch (JsonProcessingException e) {
            log.warn("node-meta 파싱 실패: {}", m.group(1));
            return new NodeMetaResult(cleanAnswer, null, List.of());
        }
    }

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
