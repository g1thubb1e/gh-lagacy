package com.ssafy.githubble.domain.ai.component.retrieve;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import dev.langchain4j.data.embedding.Embedding;
import dev.langchain4j.model.embedding.EmbeddingModel;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.neo4j.driver.Driver;
import org.neo4j.driver.Record;
import org.neo4j.driver.Session;
import org.neo4j.driver.Value;
import org.springframework.stereotype.Component;

import java.util.*;

@Slf4j
@Component
@RequiredArgsConstructor
public class GraphRetriever {

    private final Driver driver;
    private final LuceneQuerySanitizer sanitizer;

    private final EmbeddingModel embeddingModel;

    public List<VectorRetriever.ScoredResult> graphRetrieve(QueryIntent intent, String archId, String query) {
        return switch (intent) {
            case STRUCTURE_TOPIC -> graphSearch(archId, query, 3, 3, 0.65);
            case NODE_DESCRIBE -> graphSearch(archId, query, 3, 1, 0.65);
            case EDGE_DESCRIBE -> edgeSearch(archId, query, 3, 1, 0.65);
            case HUB_NODES -> findHubNodes(archId, 3);
            default -> {
                log.warn("Unknown intent: {}", intent);
                yield Collections.emptyList(); // 빈 리스트 반환 (null 방지)
            }
        };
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

    public List<VectorRetriever.ScoredResult> findHubNodes(String archId, int topK) {
        int aroundK = 3;

        // 허브 1개당 topK개 이웃 → 최대 노드 수 = topK + topK*topK
        final int maxEdges = (topK * aroundK) * 2;
        log.debug("findHubNodes: archId={}, topK={}", archId, topK);

        Map<String, String>  labelById     = new LinkedHashMap<>();
        Map<String, String>  descById      = new HashMap<>();
        Map<String, Double>  degreeById    = new HashMap<>();
        Map<String, String>  groupByNodeId = new HashMap<>();
        Map<String, Boolean> isHubById     = new HashMap<>();
        Set<String> groupIds  = new LinkedHashSet<>();
        Set<String> seenEdges = new LinkedHashSet<>();

        // 1) degree 상위 topK hub 수집 → 각 hub마다 CONNECTS_TO 1-hop 이웃을 degree 순 topK개 채집
        //    hub 자신 + per-hub topK 이웃을 합쳐 중복 제거
        String nodeCypher =
            "MATCH (arch:Architecture {id: $archId})-[:CONTAINS_NODE]->(h:Node) " +
            "WITH h ORDER BY coalesce(h.degree, 0) DESC LIMIT $topK " +
            "WITH collect(h.nodeId) AS hubIds " +
            "UNWIND hubIds AS hubId " +
            "MATCH (hub:Node {nodeId: hubId, archId: $archId}) " +
            "CALL { " +
            "  WITH hub " +
            "  MATCH (hub)-[:CONNECTS_TO]-(nbr:Node) " +
            "  WHERE nbr.archId = hub.archId " +
            "  WITH nbr ORDER BY coalesce(nbr.degree, 0) DESC LIMIT $aroundK " +
            "  RETURN collect(nbr) AS topNbrs " +
            "} " +
            "WITH hubIds, [hub] + topNbrs AS bunch " +
            "UNWIND bunch AS n " +
            "WITH DISTINCT n, hubIds " +
            "OPTIONAL MATCH (n)-[:BELONGS_TO]->(g:Group) " +
            "RETURN n.nodeId                    AS nodeId, " +
            "       coalesce(n.label, '')       AS label, " +
            "       coalesce(n.description, '') AS description, " +
            "       coalesce(n.degree, 0)       AS degree, " +
            "       g.groupId                   AS groupId, " +
            "       (n.nodeId IN hubIds)        AS isHub";

        List<VectorRetriever.ScoredResult> results = new ArrayList<>();

        try (Session session = driver.session()) {
            var nodeResult = session.run(nodeCypher,
                    Map.of("archId", archId, "topK", topK, "aroundK", aroundK));
            while (nodeResult.hasNext()) {
                var r = nodeResult.next();
                String nodeId = r.get("nodeId").asString();
                if (!labelById.containsKey(nodeId)) {
                    labelById.put(nodeId, r.get("label").asString(""));
                    descById.put(nodeId, r.get("description").asString(""));
                    degreeById.put(nodeId, r.get("degree").asDouble(0));
                    isHubById.put(nodeId, r.get("isHub").asBoolean(false));
                }
                if (!r.get("groupId").isNull()) {
                    String gid = r.get("groupId").asString();
                    groupByNodeId.putIfAbsent(nodeId, gid);
                    groupIds.add(gid);
                }
            }

            // 노드 결과 생성
            // snippet 형식: "{description}\n[hub]:{true|false}\n[groupId]:{gid}"
            for (Map.Entry<String, String> entry : labelById.entrySet()) {
                String nodeId = entry.getKey();
                String label  = entry.getValue();
                String desc   = descById.get(nodeId);
                double degree = degreeById.get(nodeId);
                boolean hub   = Boolean.TRUE.equals(isHubById.get(nodeId));
                String gid    = groupByNodeId.get(nodeId);
                String snippet = desc
                        + "\n[hub]:" + hub
                        + (gid == null ? "" : "\n[groupId]:" + gid);
                results.add(new VectorRetriever.ScoredResult("node", nodeId, label, snippet, degree));
            }

            // 2) 수집된 노드들 사이의 edge 조회 (maxEdges 상한)
            if (!labelById.isEmpty()) {
                String edgeCypher =
                    "MATCH (n:Node {archId: $archId})-[r:CONNECTS_TO]->(m:Node) " +
                    "WHERE n.nodeId IN $nodeIds AND m.nodeId IN $nodeIds " +
                    "RETURN r.edgeId                    AS edgeId, " +
                    "       coalesce(r.label, '')       AS label, " +
                    "       coalesce(r.description, '') AS description, " +
                    "       n.nodeId AS fromId, m.nodeId AS toId " +
                    "LIMIT $maxEdges";

                var edgeResult = session.run(edgeCypher,
                        Map.of("archId", archId, "nodeIds", new ArrayList<>(labelById.keySet()),
                               "maxEdges", maxEdges));
                while (edgeResult.hasNext()) {
                    var r = edgeResult.next();
                    String edgeId = r.get("edgeId").asString();
                    if (seenEdges.add(edgeId)) {
                        String label  = r.get("label").asString("");
                        String desc   = r.get("description").asString("");
                        String fromId = r.get("fromId").asString();
                        String toId   = r.get("toId").asString();
                        String snippet = "relation: " + fromId + " -- " + label + " --> " + toId
                                + (desc.isEmpty() ? "" : "\ndescription: " + desc);
                        results.add(new VectorRetriever.ScoredResult("edge", edgeId, label, snippet, 0.0));
                    }
                }

                // 3) archId로 스코핑된 그룹 조회 (중복 제거)
                if (!groupIds.isEmpty()) {
                    String groupCypher =
                        "MATCH (g:Group) " +
                        "WHERE g.groupId IN $groupIds AND g.archId = $archId " +
                        "RETURN g.groupId                    AS groupId, " +
                        "       coalesce(g.label, '')       AS label, " +
                        "       coalesce(g.description, '') AS description";

                    var groupResult = session.run(groupCypher,
                            Map.of("groupIds", new ArrayList<>(groupIds), "archId", archId));
                    while (groupResult.hasNext()) {
                        var r = groupResult.next();
                        String gid   = r.get("groupId").asString();
                        String label = r.get("label").asString("");
                        String desc  = r.get("description").asString("");
                        String snippet = "group: " + desc;
                        results.add(new VectorRetriever.ScoredResult("group", gid, label, snippet, 0.0));
                    }
                }
            }
        }

        log.info("findHubNodes: archId={}, nodes={}, edges={}, groups={}, total={}",
                archId, labelById.size(), seenEdges.size(), groupIds.size(), results.size());
        return results;
    }

    private List<Float> toFloatList(float[] arr) {
        List<Float> list = new ArrayList<>(arr.length);
        for (float f : arr) list.add(f);
        return list;
    }
}
