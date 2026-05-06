package com.ssafy.githubble.domain.ai.repository;

import com.ssafy.githubble.domain.ai.entity.AgentConversation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AgentConversationRepository extends JpaRepository<AgentConversation, Long> {
    Optional<AgentConversation> findByConversationIdAndDeletedFalse(Long conversationId);
    List<AgentConversation> findAllByAppuserIdAndDeletedFalseOrderByUpdatedAtDesc(Long appuserId);
}
