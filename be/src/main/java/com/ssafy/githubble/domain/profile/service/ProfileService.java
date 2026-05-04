package com.ssafy.githubble.domain.profile.service;

import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
import com.ssafy.githubble.domain.profile.client.GithubProfileClient;
import com.ssafy.githubble.domain.profile.domain.GithubProfile;
import com.ssafy.githubble.domain.profile.dto.GithubUserApiResponse;
import com.ssafy.githubble.domain.profile.dto.ProfileResponse;
import com.ssafy.githubble.domain.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final GithubProfileClient githubProfileClient;
    private final ProfileRepository profileRepository;
    private final GithubAccessTokenProvider githubAccessTokenProvider;

    @Transactional
    public ProfileResponse getProfile(Long appuserId, String username) {
        String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
        GithubUserApiResponse githubUser = githubProfileClient.getUser(githubAccessToken, username);

        GithubProfile profile = profileRepository.findByGithubId(githubUser.login())
                .orElseGet(() -> GithubProfile.builder().build());

        profile.updateGithubProfile(
                appuserId,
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
