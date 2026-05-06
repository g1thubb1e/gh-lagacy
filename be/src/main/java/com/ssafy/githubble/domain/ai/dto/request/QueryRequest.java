package com.ssafy.githubble.domain.ai.dto.request;

import jakarta.validation.constraints.NotBlank;

public record QueryRequest(
        @NotBlank String question,
        String archId // null/blank 허용 — 생략 시 resolveArchId() 자동 채택
) {}
