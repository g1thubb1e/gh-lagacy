package com.ssafy.githubble.domain.ai.dto.reseponse;

import com.ssafy.githubble.domain.ai.dto.SourceRef;
import com.ssafy.githubble.domain.ai.component.QueryIntent;
import lombok.Builder;
import lombok.Getter;

import java.util.List;
import java.util.UUID;

@Getter
@Builder
public class QueryResponse {
    private final String answer;
    private final QueryIntent intent;
    private final List<SourceRef> sources;
    private final boolean truncated;
    private final String resolvedArchId; // archId 생략 시 자동 채택된 값 (정보 제공용)
    private final Long conversationId;
    private final UUID conversationUuid;
}
