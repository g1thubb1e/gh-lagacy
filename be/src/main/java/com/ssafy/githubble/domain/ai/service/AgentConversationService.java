package com.ssafy.githubble.domain.ai.service;

import com.ssafy.githubble.domain.ai.dto.request.ConversationCreateRequest;
import com.ssafy.githubble.domain.ai.dto.request.ConversationTitleUpdateRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.ConversationDetailResponse;
import com.ssafy.githubble.domain.ai.dto.reseponse.ConversationResponse;
import com.ssafy.githubble.domain.ai.dto.reseponse.MessageResponse;
import com.ssafy.githubble.domain.ai.entity.AgentConversation;
import com.ssafy.githubble.domain.ai.entity.AgentMessage;
import com.ssafy.githubble.domain.ai.entity.AgentMessageRole;
import com.ssafy.githubble.domain.ai.repository.AgentConversationRepository;
import com.ssafy.githubble.domain.ai.repository.AgentMessageRepository;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(transactionManager = "jpaTransactionManager", readOnly = true)
public class AgentConversationService {

    private static final int AUTO_TITLE_MAX_LENGTH = 40;

    private final AgentConversationRepository conversationRepository;
    private final AgentMessageRepository messageRepository;

    @Transactional(transactionManager = "jpaTransactionManager")
    public AgentConversation create(Long appuserId, ConversationCreateRequest request) {
        validateAuthenticated(appuserId);
        return conversationRepository.save(AgentConversation.create(
                appuserId,
                request.snapshotId(),
                makeTitle(request.firstQuestion())
        ));
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public AgentConversation getOrCreateForQuery(Long appuserId, Long conversationId, Long snapshotId, String question) {
        validateAuthenticated(appuserId);
        if (conversationId != null) {
            return getOwnedConversation(appuserId, conversationId);
        }
        // TODO: gitdiagram/agent_source -> repository_snapshot 연동 전까지 snapshotId null 또는 임시값을 허용한다.
        // 추후 repository_snapshot 생성 흐름이 완성되면 snapshotId 필수 검증과 FK 매핑을 추가한다.
        return conversationRepository.save(AgentConversation.create(appuserId, snapshotId, makeTitle(question)));
    }

    public List<ConversationResponse> list(Long appuserId) {
        validateAuthenticated(appuserId);
        return conversationRepository.findAllByAppuserIdAndDeletedFalseOrderByUpdatedAtDesc(appuserId).stream()
                .map(ConversationResponse::from)
                .toList();
    }

    public ConversationDetailResponse detail(Long appuserId, Long conversationId) {
        AgentConversation conversation = getOwnedConversation(appuserId, conversationId);
        List<MessageResponse> messages = messageRepository
                .findAllByConversationConversationIdAndAppuserIdOrderByCreatedAtAsc(conversationId, appuserId)
                .stream()
                .map(MessageResponse::from)
                .toList();
        return new ConversationDetailResponse(ConversationResponse.from(conversation), messages);
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public ConversationResponse updateTitle(Long appuserId, Long conversationId, ConversationTitleUpdateRequest request) {
        AgentConversation conversation = getOwnedConversation(appuserId, conversationId);
        conversation.updateTitle(request.title());
        return ConversationResponse.from(conversation);
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public void delete(Long appuserId, Long conversationId) {
        AgentConversation conversation = getOwnedConversation(appuserId, conversationId);
        conversation.markDeleted();
    }

    public AgentConversation getOwnedConversation(Long appuserId, Long conversationId) {
        validateAuthenticated(appuserId);
        AgentConversation conversation = conversationRepository.findByConversationIdAndDeletedFalse(conversationId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "채팅방을 찾을 수 없습니다."));
        if (!conversation.getAppuserId().equals(appuserId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "채팅방 접근 권한이 없습니다.");
        }
        return conversation;
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public AgentMessage saveMessage(AgentConversation conversation, AgentMessageRole role, String content, String errorMessage) {
        return messageRepository.save(AgentMessage.create(conversation, role, content, errorMessage));
    }

    private void validateAuthenticated(Long appuserId) {
        if (appuserId == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "인증이 필요합니다.");
        }
    }

    private String makeTitle(String question) {
        if (question == null || question.isBlank()) {
            return "새 채팅";
        }
        String normalized = question.trim().replaceAll("\\s+", " ");
        return normalized.length() > AUTO_TITLE_MAX_LENGTH
                ? normalized.substring(0, AUTO_TITLE_MAX_LENGTH)
                : normalized;
    }
}
