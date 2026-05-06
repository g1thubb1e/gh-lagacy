package com.ssafy.githubble.domain.ai.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

public record ConversationCreateRequest(
        // TODO: repository_snapshot 연동 구현 전까지 null 허용. 추후 snapshot_id 필수 전환 예정.
        @Schema(description = "선택(nullable). repository_snapshot FK입니다. 현재 repository_snapshot 연동 구현 전까지 null을 허용합니다.", example = "10", nullable = true, requiredMode = Schema.RequiredMode.NOT_REQUIRED)
        Long snapshotId,
        @NotBlank(message = "첫 질문은 필수입니다.")
        @Schema(description = "필수. 채팅방 제목 자동 생성에 사용할 첫 질문입니다.", example = "이 저장소의 인증 흐름은 어디서 시작하나요?", requiredMode = Schema.RequiredMode.REQUIRED)
        String firstQuestion
) {
}
