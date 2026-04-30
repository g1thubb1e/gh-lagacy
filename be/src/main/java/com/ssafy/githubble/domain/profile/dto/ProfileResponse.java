package com.ssafy.githubble.domain.profile.dto;

import java.time.LocalDateTime;

public record ProfileResponse(
        Long gitprofileId,
        Long appuserId,
        String githubId,
        String name,
        String githubAvatarUrl,
        String type,
        String company,
        String blog,
        String location,
        String email,
        String bio,
        Integer publicReposCount,
        LocalDateTime createdAt,
        Short commitYear,
        String gitprofileUuid
) {
}
