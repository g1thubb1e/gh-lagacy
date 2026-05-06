package com.ssafy.githubble.domain.ai.entity;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Getter
@Table(name = "agent_conversation")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@EntityListeners(AuditingEntityListener.class)
public class AgentConversation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "conversation_id")
    private Long conversationId;

    @Column(name = "app_user_id", nullable = false)
    private Long appuserId;

    // TODO: repository_snapshot 연동 구현 전까지 null을 허용한다.
    // gitdiagram/agent_source 파트가 완성되면 repository_snapshot.snapshot_id FK 기준으로 필수화한다.
    @Column(name = "snapshot_id")
    private Long snapshotId;

    @Column(name = "title", length = 200)
    private String title;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "conversation_uuid", nullable = false, unique = true)
    private UUID conversationUuid;

    @Column(name = "is_deleted", nullable = false)
    private Boolean deleted;

    public static AgentConversation create(Long appuserId, Long snapshotId, String title) {
        AgentConversation conversation = new AgentConversation();
        conversation.appuserId = appuserId;
        conversation.snapshotId = snapshotId;
        conversation.title = normalizeTitle(title);
        conversation.conversationUuid = UUID.randomUUID();
        conversation.deleted = false;
        return conversation;
    }

    @PrePersist
    public void prePersist() {
        if (conversationUuid == null) {
            conversationUuid = UUID.randomUUID();
        }
        if (deleted == null) {
            deleted = false;
        }
        title = normalizeTitle(title);
    }

    public void updateTitle(String title) {
        this.title = normalizeTitle(title);
    }

    public void markDeleted() {
        this.deleted = true;
    }

    private static String normalizeTitle(String title) {
        String fallback = "새 채팅";
        if (title == null || title.isBlank()) {
            return fallback;
        }
        String normalized = title.trim().replaceAll("\s+", " ");
        return normalized.length() > 200 ? normalized.substring(0, 200) : normalized;
    }
}
