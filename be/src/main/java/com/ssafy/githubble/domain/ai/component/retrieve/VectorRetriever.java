package com.ssafy.githubble.domain.ai.component.retrieve;

import dev.langchain4j.data.segment.TextSegment;
import dev.langchain4j.model.embedding.EmbeddingModel;
import dev.langchain4j.store.embedding.EmbeddingMatch;
import dev.langchain4j.store.embedding.EmbeddingSearchRequest;
import dev.langchain4j.store.embedding.EmbeddingStore;
import dev.langchain4j.store.embedding.filter.MetadataFilterBuilder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.neo4j.driver.Driver;
import org.neo4j.driver.Session;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class VectorRetriever {

    private final EmbeddingModel embeddingModel;
    private final EmbeddingStore<TextSegment> embeddingStore;
    private final Driver driver;

    private final int topKNode = 4;
    private final int topKEdge = 8;
    private final double minScore = 0.085;

    public List<ScoredResult> findSimilarNodes(String archId, String query) {
        return findSimilar(archId, query, "node");
    }

    public List<ScoredResult> findSimilarEdges(String archId, String query) {
        return findSimilar(archId, query, "edge");
    }

    private List<ScoredResult> findSimilar(String archId, String query, String kind) {
        var queryEmbedding = embeddingModel.embed(query).content();
        var filter = MetadataFilterBuilder.metadataKey("archId").isEqualTo(archId)
                .and(MetadataFilterBuilder.metadataKey("kind").isEqualTo(kind));

        var request = EmbeddingSearchRequest.builder()
                .queryEmbedding(queryEmbedding)
                .maxResults("node".equals(kind) ? topKNode : topKEdge)
                .minScore(minScore)
                .filter(filter)
                .build();

        List<EmbeddingMatch<TextSegment>> matches = embeddingStore.search(request).matches()
                .stream()
                .filter(m -> m.score() >= minScore)
                .toList();
        log.info("Vector search: kind={}, archId={}, hits={}", kind, archId, matches.size());
        log.debug("Vector search query='{}'", query);

        List<String> refIds = matches.stream()
                .map(m -> m.embedded().metadata().getString("refId"))
                .toList();

        if (refIds.isEmpty()) {
            return List.of();
        }

        return hydrateResults(kind, refIds, matches);
    }

    private List<ScoredResult> hydrateResults(String kind, List<String> refIds,
                                               List<EmbeddingMatch<TextSegment>> matches) {
        Map<String, Double> scoreMap = new java.util.HashMap<>();
        for (EmbeddingMatch<TextSegment> m : matches) {
            String refId = m.embedded().metadata().getString("refId");
            scoreMap.put(refId, m.score());
        }

        List<ScoredResult> results = new ArrayList<>();

        try (Session session = driver.session()) {
            if ("node".equals(kind)) {
                var result = session.run("""
                    MATCH (n:Node) WHERE n.compositeId IN $ids
                    OPTIONAL MATCH (n)-[:BELONGS_TO]->(g:Group)
                    RETURN n, g
                    """, Map.of("ids", refIds));
                while (result.hasNext()) {
                    var r = result.next();
                    var n = r.get("n").asNode();
                    String refId = n.get("compositeId").asString();
                    double score = scoreMap.getOrDefault(refId, 0.0);
                    String snippet = n.get("label").asString() + " — " + n.get("description").asString()
                            + String.format(" [similarity: %.4f]", score);
                    results.add(new ScoredResult(
                            "node", n.get("nodeId").asString(), n.get("label").asString(),
                            snippet, score
                    ));
                }
            } else if ("edge".equals(kind)) {
                var result = session.run("""
                    MATCH (from:Node)-[r:CONNECTS_TO]->(to:Node)
                    WHERE r.edgeId IN $ids
                    RETURN r.edgeId AS edgeId,
                           coalesce(r.label, '')       AS label,
                           coalesce(r.description, '') AS desc,
                           from.nodeId AS fromId,
                           to.nodeId   AS toId
                    """, Map.of("ids", refIds));
                while (result.hasNext()) {
                    var r = result.next();
                    String edgeId = r.get("edgeId").asString();
                    String label = r.get("label").asString("");
                    String desc = r.get("desc").asString("");
                    String fromId = r.get("fromId").asString();
                    String toId = r.get("toId").asString();
                    double score = scoreMap.getOrDefault(edgeId, 0.0);
                    String snippet = "relation:" + fromId + " -- " + label + " --> " + toId
                            + (desc.isEmpty() ? "" : "\ndescription: " + desc)
                            + String.format(" [similarity: %.4f]", score);
                    results.add(new ScoredResult(
                            "edge", edgeId, label, snippet, score
                    ));
                }
            }
        }
        return results;
    }

    public record ScoredResult(String type, String id, String label, String snippet, double score) {}
}
