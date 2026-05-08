package com.ssafy.githubble.domain.sse.dto.request;

import jakarta.validation.constraints.NotBlank;

public record SseJobCheckRequest(
        @NotBlank(message = "jobId는 필수입니다.")
        String jobId
) {
}
