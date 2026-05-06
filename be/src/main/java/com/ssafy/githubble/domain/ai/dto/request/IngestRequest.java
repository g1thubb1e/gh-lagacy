package com.ssafy.githubble.domain.ai.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.ssafy.githubble.domain.ai.dto.GraphPayload;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true) // 이 부분이 핵심입니다!
public class IngestRequest {

    @NotBlank
    private String username;

    @NotBlank
    private String repo;

    private String attempt;

    @NotNull
    @Valid
    private GraphPayload graph;
}
