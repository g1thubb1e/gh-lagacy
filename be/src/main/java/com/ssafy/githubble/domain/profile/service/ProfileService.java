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
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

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
    @Qualifier("jpaTransactionTemplate")
    private final TransactionTemplate transactionTemplate;

    // 나의 프로필 조회
    public ProfileResponse getMyProfile(Long appuserId) {
        User user = userRepository.findById(appuserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));

        if (Boolean.TRUE.equals(user.getIsDeleted())) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "비활성화된 계정입니다.");
        }

        if (user.getUsername() == null || user.getUsername().isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "GitHub 재로그인이 필요합니다.");
        }
        return getServiceUserProfile(appuserId, user);
    }

    // 사용자 프로필 조회
    public ProfileResponse getProfile(Long appuserId, String username) {
        return userRepository.findByUsernameAndIsDeletedFalse(username)
                .map(user -> getServiceUserProfile(appuserId, user))
                .orElseGet(() -> getExternalProfile(appuserId, username));
    }

    // 서비스 사용자 프로필 조회
    private ProfileResponse getServiceUserProfile(Long requesterAppuserId, User profileUser) {
        return profileRepository.findByUsername(profileUser.getUsername())
                .filter(this::isFresh)
                .map(ProfileResponse::from)
                .orElseGet(() -> refreshProfile(requesterAppuserId, profileUser));
    }

    // 24시간이 지나면 프로필 정보 업데이트
    private boolean isFresh(GithubProfile profile) {
        LocalDateTime updatedAt = profile.getUpdatedAt();
        return updatedAt != null && updatedAt.isAfter(LocalDateTime.now().minus(PROFILE_CACHE_TTL));
    }

    // 프로필 업데이트: 외부 API 호출 + 저장(TX)
    private ProfileResponse refreshProfile(Long appuserId, User profileUser) {
        GithubUserApiResponse githubUser = fetchGithubUser(appuserId, profileUser.getUsername());
        return saveOrUpdateProfile(profileUser, githubUser);
    }


    private ProfileResponse saveOrUpdateProfile(User profileUser, GithubUserApiResponse githubUser) {
        return transactionTemplate.execute(status -> {
            GithubProfile profile = profileRepository.findByUsername(githubUser.login())
                    .orElseGet(() -> GithubProfile.builder().build());

            profile.updateGithubProfile(
                    profileUser.getAppUserId(),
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
        });
    }

    // 서비스 사용자가 아닌 프로필 조회
    private ProfileResponse getExternalProfile(Long appuserId, String username) {
        GithubUserApiResponse githubUser = fetchGithubUser(appuserId, username);
        return ProfileResponse.from(githubUser);
    }

    // 깃허브 프로필 호출
    private GithubUserApiResponse fetchGithubUser(Long appuserId, String username) {
        String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
        return githubProfileClient.getUser(githubAccessToken, username);
    }
}
