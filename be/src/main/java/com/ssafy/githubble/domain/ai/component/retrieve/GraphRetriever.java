package com.ssafy.githubble.domain.ai.component.retrieve;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.model.embedding.EmbeddingModel;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.neo4j.driver.Driver;
import org.neo4j.driver.Record;
import org.neo4j.driver.Session;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class GraphRetriever {

    private final Driver driver;
    private final LuceneQuerySanitizer sanitizer;

    private final EmbeddingModel embeddingModel;

    public List<VectorRetriever.ScoredResult> fulltextRetrieve(String archId, String query) {
        return fulltextSearch(archId, query);
    }

    public List<VectorRetriever.ScoredResult> graphRetrieve(QueryIntent intent, String archId, String query) {
        return switch (intent) {
            case STRUCTURE_TOPIC -> graphSearch(archId, query, 3, 3, 0.65);
            case NODE_DESCRIBE -> graphSearch(archId, query, 3, 1, 0.65);
            case EDGE_DESCRIBE -> edgeSearch(archId, query, 3, 1, 0.65);
            default -> {
                log.warn("Unknown intent: {}", intent);
                yield Collections.emptyList(); // 빈 리스트 반환 (null 방지)
            }
        };
    }

    public List<VectorRetriever.ScoredResult> fulltextSearch(String archId, String query) {
        String lucene = sanitizer.escape(query);
        List<VectorRetriever.ScoredResult> results = new ArrayList<>();

        try (Session session = driver.session()) {
            // 노드 풀텍스트 검색
            var nodeResult = session.run("""
                CALL db.index.fulltext.queryNodes('nodeLabelFulltext', $lucene) YIELD node AS n, score
                WHERE (n)<-[:CONTAINS_NODE]-(:Architecture {id:$archId})
                RETURN n.nodeId AS id, n.label AS label, n.description AS desc, score
                LIMIT 10
                """, Map.of("lucene", lucene, "archId", archId));
            while (nodeResult.hasNext()) {
                var r = nodeResult.next();
                results.add(new VectorRetriever.ScoredResult(
                        "node",
                        r.get("id").asString(),
                        r.get("label").asString(),
                        r.get("label").asString() + " — " + r.get("desc").asString(),
                        r.get("score").asDouble()
                ));
            }

            // 엣지 풀텍스트 검색
            var edgeResult = session.run("""
                CALL db.index.fulltext.queryNodes('edgeLabelFulltext', $lucene) YIELD node AS et, score
                WHERE EXISTS {
                  MATCH (et)-[:DESCRIBES_EDGE]->(x:Node)<-[:CONTAINS_NODE]-(:Architecture {id:$archId})
                }
                RETURN et.compositeId AS id, et.label AS label, et.description AS desc, score
                LIMIT 10
                """, Map.of("lucene", lucene, "archId", archId));
            while (edgeResult.hasNext()) {
                var r = edgeResult.next();
                results.add(new VectorRetriever.ScoredResult(
                        "edge",
                        r.get("id").asString(),
                        r.get("label").asString(),
                        r.get("label").asString() + " — " + r.get("desc").asString(),
                        r.get("score").asDouble()
                ));
            }
        }
        return results;
    }

    public List<VectorRetriever.ScoredResult> graphSearch(String archId, String query, int topK, int graphHops, double minScore) {
        Embedding queryEmbedding = embeddingModel.embed(query).content();
        List<Float> queryVector = toFloatList(queryEmbedding.vector());

        List<VectorRetriever.ScoredResult> results = new ArrayList<>();
        List<String> topCompositeIds = new ArrayList<>();
        Map<String, Double> scoreByCompositeId = new HashMap<>();

        int topKExpanded = topK * 10;

        String nodeCypher =
//                선택 1: 전체 인덱스에서 topK *10개를 ANN으로 먼저 뽑고, 그 다음 archId로 후처리 필터링.
//                "CALL db.index.vector.queryNodes('node_embedding_idx', $topKExpanded, $queryVector) " +
//                "YIELD node AS seed, score AS seedScore " +
//                "WHERE seed.archId = $archId " +
//                "WITH seed, seedScore ORDER BY seedScore DESC LIMIT $topK " +

                // 선택 2: 해당 archId에 속한 노드만 탐색하고, 모든 노드에 대해 정확한 코사인 유사도 계산.
                "MATCH (arch:Architecture {id: $archId})-[:CONTAINS_NODE]->(seed:Node) " +
                "WHERE seed.embedding IS NOT NULL " +
                "WITH seed, vector.similarity.cosine(seed.embedding, $queryVector) AS seedScore " +
                "WHERE seedScore >= $minScore " +
                "ORDER BY seedScore DESC LIMIT $topK " +

                // 동일 한 로직
                "MATCH p = (seed)-[:CONNECTS_TO*0.." + graphHops + "]-(reachable:Node) " +
                "WHERE reachable.embedding IS NOT NULL " +
                "  AND ALL(n IN nodes(p) WHERE n.embedding IS NOT NULL " +
                "       AND vector.similarity.cosine(n.embedding, $queryVector) >= $minScore) " +
                "WITH DISTINCT reachable, " +
                "     vector.similarity.cosine(reachable.embedding, $queryVector) AS score " +
                "WHERE score >= $minScore " +
                "RETURN reachable.compositeId AS compositeId, reachable.nodeId AS nodeId, " +
                "       reachable.label AS label, reachable.description AS desc, score " +
                "ORDER BY score DESC " +
                "LIMIT 10";

        String edgeCypher =
                "MATCH (n:Node)-[r:CONNECTS_TO]->(m:Node) " +
                        "WHERE n.compositeId IN $ids OR m.compositeId IN $ids " +
                        "RETURN r.edgeId AS edgeId, " +
                        "       coalesce(r.label, '') AS label, " +
                        "       coalesce(r.description, '') AS description, " +
                        "       n.compositeId AS fromCompositeId, " +
                        "       m.compositeId AS toCompositeId, " +
                        "       n.nodeId AS fromId, " +
                        "       m.nodeId AS toId";

        try (Session session = driver.session()) {
            var nodeResult = session.run(nodeCypher, Map.of(
                    "topK", topK,
                    "queryVector", queryVector,
                    "archId", archId,
                    "minScore", minScore
            ));
            while (nodeResult.hasNext()) {
                var r = nodeResult.next();
                String compositeId = r.get("compositeId").asString();
                String id = r.get("nodeId").asString();
                String label = r.get("label").asString("");
                String desc = r.get("desc").asString("");
                double score = r.get("score").asDouble();
                results.add(new VectorRetriever.ScoredResult(
                        "node", id, label, "description: " + desc, score
                ));
                topCompositeIds.add(compositeId);
                scoreByCompositeId.put(compositeId, score);
            }

            if (!topCompositeIds.isEmpty()) {
                var edgeResult = session.run(edgeCypher, Map.of("ids", topCompositeIds));
                while (edgeResult.hasNext()) {
                    var r = edgeResult.next();
                    String edgeId = r.get("edgeId").asString();
                    String label = r.get("label").asString("");
                    String desc = r.get("description").asString("");
                    String fromCid = r.get("fromCompositeId").asString();
                    String toCid = r.get("toCompositeId").asString();
                    String fromId = r.get("fromId").asString();
                    String toId = r.get("toId").asString();
                    String snippet = "relation: " + fromId + " -- " + label + " --> " + toId
                            + (desc.isEmpty() ? "" : "\ndescription: " + desc);
                    double edgeScore = (scoreByCompositeId.getOrDefault(fromCid, 0.0)
                            + scoreByCompositeId.getOrDefault(toCid, 0.0)) / 2.0;
                    results.add(new VectorRetriever.ScoredResult(
                            "edge", edgeId, label, snippet, edgeScore
                    ));
                }
            }
        }
        log.info("GraphSearch: archId={}, nodes={}, total={}",
                archId, topCompositeIds.size(), results.size());
        log.debug("GraphSearch query='{}'", query);
        return results;
    }

    public List<VectorRetriever.ScoredResult> edgeSearch(String archId, String query, int topK, int graphHops, double minScore) {
        Embedding queryEmbedding = embeddingModel.embed(query).content();
        List<Float> queryVector = toFloatList(queryEmbedding.vector());

        List<VectorRetriever.ScoredResult> results = new ArrayList<>();
        List<String> topCompositeIds = new ArrayList<>();
        Map<String, Double> scoreByCompositeId = new HashMap<>();

        // 코사인 유사도로 상위 EdgeText 검색
        String etCypher =
                "MATCH (arch:Architecture {id: $archId})-[:CONTAINS_EDGE]->(et:EdgeText) " +
                "WHERE et.embedding IS NOT NULL " +
                "MATCH (from:Node {archId: $archId, nodeId: et.fromNodeId})" +
                "     -[r:CONNECTS_TO]->" +
                "     (to:Node   {archId: $archId, nodeId: et.toNodeId}) " +
                "WITH et, r.edgeId AS edgeId, vector.similarity.cosine(et.embedding, $queryVector) AS score " +
                "WHERE score >= $minScore " +
                "RETURN edgeId AS id, et.compositeId AS compositeId, et.fromNodeId AS fromNodeId, " +
                "       et.toNodeId AS toNodeId, et.label AS label, coalesce(et.description, '') AS desc, score " +
                "ORDER BY score DESC LIMIT $topK";

        // 검색된 EdgeText 에 직접 연결된 노드 조회
        String nodeCypher =
                "MATCH (et:EdgeText)-[:DESCRIBES_EDGE]->(n:Node) " +
                "WHERE et.compositeId IN $ids " +
                "RETURN n.nodeId AS nodeId, " +
                "       coalesce(n.label, '') AS label, " +
                "       coalesce(n.description, '') AS description, " +
                "       et.compositeId AS etCompositeId";

        try (Session session = driver.session()) {
            var etResult = session.run(etCypher, Map.of(
                    "topK", topK,
                    "queryVector", queryVector,
                    "archId", archId,
                    "minScore", minScore
            ));
            while (etResult.hasNext()) {
                var r = etResult.next();
                String id = r.get("id").asString();
                String compositeId = r.get("compositeId").asString();
                String fromNodeId = r.get("fromNodeId").asString();
                String toNodeId = r.get("toNodeId").asString();
                String label = r.get("label").asString("");
                String desc = r.get("desc").asString("");
                double score = r.get("score").asDouble();
                String snippet = "relation: " + fromNodeId + " -- " + label + " --> " + toNodeId
                        + (desc.isEmpty() ? "" : "\ndescription: " + desc);
                results.add(new VectorRetriever.ScoredResult("edge", id, label, snippet, score));
                topCompositeIds.add(compositeId);
                scoreByCompositeId.put(compositeId, score);
            }

            if (!topCompositeIds.isEmpty()) {
                Map<String, Double> nodeMaxScore = new HashMap<>();
                Map<String, VectorRetriever.ScoredResult> nodeResultMap = new LinkedHashMap<>();
                var nodeResult = session.run(nodeCypher, Map.of("ids", topCompositeIds));
                while (nodeResult.hasNext()) {
                    var r = nodeResult.next();
                    String nodeId = r.get("nodeId").asString();
                    String label = r.get("label").asString("");
                    String desc = r.get("description").asString("");
                    double score = scoreByCompositeId.getOrDefault(r.get("etCompositeId").asString(), 0.0);
                    if (score > nodeMaxScore.getOrDefault(nodeId, -1.0)) {
                        nodeMaxScore.put(nodeId, score);
                        nodeResultMap.put(nodeId, new VectorRetriever.ScoredResult(
                                "node", nodeId, label, "description: " + desc, score
                        ));
                    }
                }
                results.addAll(nodeResultMap.values());
            }
        }
        log.info("EdgeSearch: archId={}, edges={}, total={}", archId, topCompositeIds.size(), results.size());
        log.debug("EdgeSearch query='{}'", query);
        return results;
    }

    private List<Float> toFloatList(float[] arr) {
        List<Float> list = new ArrayList<>(arr.length);
        for (float f : arr) list.add(f);
        return list;
    }
}
