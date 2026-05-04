package com.ssafy.githubble.domain.github.support;

import com.ssafy.githubble.domain.auth.domain.User;
import com.ssafy.githubble.domain.auth.repository.UserRepository;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class GithubAccessTokenProvider {

    private final UserRepository userRepository;

    public String getGithubAccessToken(Long appuserId) {
        if (appuserId == null) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요.");
        }

        User user = userRepository.findById(appuserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));
        String githubAccessToken = user.getGithubAccessToken();
        if (githubAccessToken == null || githubAccessToken.isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "GitHub 재로그인이 필요합니다.");
        }
        return githubAccessToken;
    }
}
