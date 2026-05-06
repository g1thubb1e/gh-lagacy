package com.ssafy.githubble.domain.ai.dto.reseponse;

import com.ssafy.githubble.domain.ai.entity.AgentConversation;

import java.time.LocalDateTime;
import java.util.UUID;

public record ConversationResponse(
        Long conversationId,
        Long appuserId,
        Long snapshotId,
        String title,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        UUID conversationUuid
) {
    public static ConversationResponse from(AgentConversation conversation) {
        return new ConversationResponse(
                conversation.getConversationId(),
                conversation.getAppuserId(),
                conversation.getSnapshotId(),
                conversation.getTitle(),
                conversation.getCreatedAt(),
                conversation.getUpdatedAt(),
                conversation.getConversationUuid()
        );
    }
}
