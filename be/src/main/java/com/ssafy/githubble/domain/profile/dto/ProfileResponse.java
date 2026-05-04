package com.ssafy.githubble.domain.profile.dto;

import com.ssafy.githubble.domain.profile.domain.GithubProfile;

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
    public static ProfileResponse from(GithubProfile profile) {
        return new ProfileResponse(
                profile.getGitprofileId(),
                profile.getAppuserId(),
                profile.getGithubId(),
                profile.getName(),
                profile.getGithubAvatarUrl(),
                profile.getType(),
                profile.getCompany(),
                profile.getBlog(),
                profile.getLocation(),
                profile.getEmail(),
                profile.getBio(),
                profile.getPublicReposCount(),
                profile.getCreatedAt(),
                profile.getCommitYear(),
                profile.getGitprofileUuid()
        );
    }
}
