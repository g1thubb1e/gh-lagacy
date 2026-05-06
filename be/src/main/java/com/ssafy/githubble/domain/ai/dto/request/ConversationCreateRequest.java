package com.ssafy.githubble.domain.ai.dto.request;

import jakarta.validation.constraints.NotBlank;

public record ConversationCreateRequest(
        // TODO: repository_snapshot 연동 구현 전까지 null 허용. 추후 snapshot_id 필수 전환 예정.
        Long snapshotId,
        @NotBlank(message = "첫 질문은 필수입니다.")
        String firstQuestion
) {
}
