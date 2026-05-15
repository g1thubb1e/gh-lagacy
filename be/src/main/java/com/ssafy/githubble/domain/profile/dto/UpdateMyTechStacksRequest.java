package com.ssafy.githubble.domain.profile.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record UpdateMyTechStacksRequest(
        @NotEmpty
        List<@NotNull UUID> techStackUuids
) {
}
