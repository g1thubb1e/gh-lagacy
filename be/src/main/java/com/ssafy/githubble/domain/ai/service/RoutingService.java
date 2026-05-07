package com.ssafy.githubble.domain.ai.service;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import com.ssafy.githubble.domain.ai.component.RoutingAssistant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class RoutingService {

    private final RoutingAssistant routingAssistant;

    public QueryIntent classify(String query) {
        String raw = routingAssistant.classify(query);
        String token = raw == null ? "" : raw.strip().toUpperCase();
        try {
            QueryIntent intent = QueryIntent.valueOf(token);
            log.info("Routing: query='{}' → intent={}", query, intent);
            return intent;
        } catch (IllegalArgumentException e) {
            log.warn("Routing: unrecognized token='{}' for query='{}', fallback to FALLBACK", token, query);
            return QueryIntent.FALLBACK;
        }
    }
}
