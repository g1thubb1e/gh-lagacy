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
import java.util.UUID;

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
                request.repoId(),
                makeTitle(request.firstQuestion())
        ));
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public AgentConversation getOrCreateForQuery(Long appuserId, UUID conversationUuid, Long repoId, String question) {
        validateAuthenticated(appuserId);
        if (conversationUuid != null) {
            return getOwnedConversation(appuserId, conversationUuid);
        }
        return conversationRepository.save(AgentConversation.create(appuserId, repoId, makeTitle(question)));
    }

    public List<ConversationResponse> list(Long appuserId) {
        validateAuthenticated(appuserId);
        return conversationRepository.findAllByAppuserIdAndDeletedFalseOrderByUpdatedAtDesc(appuserId).stream()
                .map(ConversationResponse::from)
                .toList();
    }

    public ConversationDetailResponse detail(Long appuserId, UUID conversationUuid) {
        AgentConversation conversation = getOwnedConversation(appuserId, conversationUuid);
        List<MessageResponse> messages = messageRepository
                .findAllByConversationConversationIdAndAppuserIdOrderByCreatedAtAsc(conversation.getConversationId(), appuserId)
                .stream()
                .map(MessageResponse::from)
                .toList();
        return new ConversationDetailResponse(ConversationResponse.from(conversation), messages);
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public ConversationResponse updateTitle(Long appuserId, UUID conversationUuid, ConversationTitleUpdateRequest request) {
        AgentConversation conversation = getOwnedConversation(appuserId, conversationUuid);
        conversation.updateTitle(request.title());
        return ConversationResponse.from(conversation);
    }

    @Transactional(transactionManager = "jpaTransactionManager")
    public void delete(Long appuserId, UUID conversationUuid) {
        AgentConversation conversation = getOwnedConversation(appuserId, conversationUuid);
        conversation.markDeleted();
    }

    public AgentConversation getOwnedConversation(Long appuserId, UUID conversationUuid) {
        validateAuthenticated(appuserId);
        AgentConversation conversation = conversationRepository.findByConversationUuidAndDeletedFalse(conversationUuid)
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
