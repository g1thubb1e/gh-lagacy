package com.ssafy.githubble.domain.profile.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;

// /api/v1/profiles/me/repositories 프론트 응답 DTO
public record RepoResponse(
        Long githubRepoId,
        String username,
        String repoName,
        String description,
        String htmlUrl,
        String language,
        int stargazerCnt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
