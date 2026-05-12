package com.ssafy.githubble.domain.ai.repository;

import com.ssafy.githubble.domain.ai.entity.AgentConversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AgentConversationRepository extends JpaRepository<AgentConversation, Long> {
    Optional<AgentConversation> findByConversationUuidAndIsDeletedFalse(UUID conversationUuid);
    List<AgentConversation> findAllByAppUser_AppUserIdAndIsDeletedFalseOrderByUpdatedAtDesc(Long appuserId);
    List<AgentConversation> findAllByAppUser_AppUserIdAndRepository_RepoIdAndIsDeletedFalseOrderByUpdatedAtDesc(Long appuserId, Long repoId);
}
