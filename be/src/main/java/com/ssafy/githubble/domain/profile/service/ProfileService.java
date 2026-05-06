package com.ssafy.githubble.domain.profile.service;

import com.ssafy.githubble.domain.auth.domain.User;
import com.ssafy.githubble.domain.auth.repository.UserRepository;
import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
import com.ssafy.githubble.domain.profile.client.GithubProfileClient;
import com.ssafy.githubble.domain.profile.domain.GithubProfile;
import com.ssafy.githubble.domain.profile.dto.GithubUserApiResponse;
import com.ssafy.githubble.domain.profile.dto.ProfileResponse;
import com.ssafy.githubble.domain.profile.repository.ProfileRepository;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private static final Duration PROFILE_CACHE_TTL = Duration.ofHours(24);

    private final GithubProfileClient githubProfileClient;
    private final ProfileRepository profileRepository;
    private final GithubAccessTokenProvider githubAccessTokenProvider;
    private final UserRepository userRepository;

    @Transactional
    public ProfileResponse getMyProfile(Long appuserId) {
        User user = userRepository.findById(appuserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));
        String username = user.getUsername();
        if (username == null || username.isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "GitHub 재로그인이 필요합니다.");
        }
        return getProfile(appuserId, username);
    }

    @Transactional
    public ProfileResponse getProfile(Long appuserId, String username) {
        return profileRepository.findByUsername(username)
                .filter(this::isFresh)
                .map(ProfileResponse::from)
                .orElseGet(() -> refreshProfile(appuserId, username));
    }

    private boolean isFresh(GithubProfile profile) {
        LocalDateTime updatedAt = profile.getUpdatedAt();
        return updatedAt != null && updatedAt.isAfter(LocalDateTime.now().minus(PROFILE_CACHE_TTL));
    }

    private ProfileResponse refreshProfile(Long appuserId, String username) {
        String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
        GithubUserApiResponse githubUser = githubProfileClient.getUser(githubAccessToken, username);

        GithubProfile profile = profileRepository.findByUsername(githubUser.login())
                .orElseGet(() -> GithubProfile.builder().build());
        Long profileAppuserId = userRepository.findByUsername(githubUser.login())
                .map(User::getAppUserId)
                .orElse(null);

        profile.updateGithubProfile(
                profileAppuserId,
                githubUser.id(),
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
                githubUser.createdAt()
        );

        return ProfileResponse.from(profileRepository.save(profile));
    }
}
