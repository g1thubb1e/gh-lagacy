package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.dto.request.ConversationCreateRequest;
import com.ssafy.githubble.domain.ai.dto.request.ConversationTitleUpdateRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.ConversationDetailResponse;
import com.ssafy.githubble.domain.ai.dto.reseponse.ConversationResponse;
import com.ssafy.githubble.domain.ai.entity.AgentConversation;
import com.ssafy.githubble.domain.ai.service.AgentConversationService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/agent/conversations")
@RequiredArgsConstructor
@Tag(name = "AI Conversation", description = "AI 채팅방과 메시지 조회/관리 API")
@SecurityRequirement(name = "cookieAuth")
public class AgentConversationController {

    private final AgentConversationService conversationService;

    @Operation(summary = "AI 채팅방 생성", description = "로그인 사용자의 새 AI 채팅방을 생성합니다. 요청 필드: firstQuestion 필수, repoId 선택.")
    @PostMapping
    public ResponseEntity<ApiResult<ConversationResponse>> create(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody ConversationCreateRequest request
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        AgentConversation conversation = conversationService.create(appuserId, request);
        return ApiResult.success(SuccessCode.CREATED, ConversationResponse.from(conversation));
    }

    @Operation(summary = "AI 채팅방 목록 조회", description = "로그인 사용자의 AI 채팅방 목록을 최신 수정 순으로 조회합니다. 요청 body는 없습니다.")
    @GetMapping
    public ResponseEntity<ApiResult<List<ConversationResponse>>> list(HttpServletRequest httpServletRequest) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        return ApiResult.success(SuccessCode.SUCCESS, conversationService.list(appuserId));
    }

    @Operation(summary = "AI 채팅방 상세 조회", description = "채팅방 정보와 저장된 메시지 목록을 조회합니다. path의 conversationUuid 필수.")
    @GetMapping("/{conversationUuid}")
    public ResponseEntity<ApiResult<ConversationDetailResponse>> detail(
            HttpServletRequest httpServletRequest,
            @PathVariable UUID conversationUuid
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        return ApiResult.success(SuccessCode.SUCCESS, conversationService.detail(appuserId, conversationUuid));
    }

    @Operation(summary = "AI 채팅방 제목 수정", description = "로그인 사용자가 소유한 AI 채팅방 제목을 수정합니다. path의 conversationUuid 필수. 요청 필드: title 필수, 최대 200자.")
    @PatchMapping("/{conversationUuid}/title")
    public ResponseEntity<ApiResult<ConversationResponse>> updateTitle(
            HttpServletRequest httpServletRequest,
            @PathVariable UUID conversationUuid,
            @Valid @RequestBody ConversationTitleUpdateRequest request
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        return ApiResult.success(SuccessCode.UPDATED,
                conversationService.updateTitle(appuserId, conversationUuid, request));
    }

    @Operation(summary = "AI 채팅방 삭제", description = "로그인 사용자가 소유한 AI 채팅방을 soft delete 처리합니다. path의 conversationUuid 필수. 요청 body는 없습니다.")
    @DeleteMapping("/{conversationUuid}")
    public ResponseEntity<ApiResult<Void>> delete(
            HttpServletRequest httpServletRequest,
            @PathVariable UUID conversationUuid
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        conversationService.delete(appuserId, conversationUuid);
        return ApiResult.success(SuccessCode.DELETED);
    }
}
