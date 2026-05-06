package com.ssafy.githubble.domain.ai.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.ssafy.githubble.domain.ai.dto.GraphPayload;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@JsonIgnoreProperties(ignoreUnknown = true)
public record IngestRequest(
        @NotBlank String username,
        @NotBlank String repo,
        String attempt,
        @NotNull @Valid GraphPayload graph
) {}
