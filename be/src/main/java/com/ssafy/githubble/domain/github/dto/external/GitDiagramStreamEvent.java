package com.ssafy.githubble.domain.github.dto.external;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.Map;

public record GitDiagramStreamEvent(
        String status,
        @JsonProperty("session_id") String sessionId,
        Map<String, Object> data
) {
}
