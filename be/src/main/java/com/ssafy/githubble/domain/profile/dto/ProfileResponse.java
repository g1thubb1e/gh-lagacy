package com.ssafy.githubble.domain.profile.dto;

import com.ssafy.githubble.domain.profile.domain.GithubProfile;

import java.time.LocalDateTime;

public record ProfileResponse(
        Long gitprofileId,
        Long appuserId,
        String username,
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
                profile.getUsername(),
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

    public static ProfileResponse from(GithubUserApiResponse githubUser) {
        return new ProfileResponse(
                null,
                null,
                githubUser.login(),
                githubUser.name(),
                githubUser.avatarUrl(),
                githubUser.type(),
                githubUser.company(),
                githubUser.blog(),
                githubUser.location(),
                githubUser.email(),
                githubUser.bio(),
                githubUser.publicRepos(),
                githubUser.createdAt(),
                null,
                null
        );
    }
}
