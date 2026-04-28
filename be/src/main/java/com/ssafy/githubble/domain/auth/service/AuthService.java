package com.ssafy.githubble.domain.auth.service;

import com.ssafy.githubble.domain.auth.client.GithubOAuthClient;
import com.ssafy.githubble.properties.GithubOAuthProperties;
import com.ssafy.githubble.properties.JwtProperties;
import com.ssafy.githubble.domain.auth.domain.User;
import com.ssafy.githubble.domain.auth.dto.GithubUserResponse;
import com.ssafy.githubble.domain.auth.dto.TokenCookieResponse;
import com.ssafy.githubble.domain.auth.jwt.JwtTokenProvider;
import com.ssafy.githubble.domain.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;

@Service
@RequiredArgsConstructor
public class AuthService {
    private static final String GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";

    private final UserRepository userRepository;
    private final GithubOAuthProperties githubOAuthProperties;
    private final GithubOAuthClient githubOAuthClient;
    private final JwtTokenProvider jwtTokenProvider;
    private final JwtProperties jwtProperties;

    public String createCookieString(String cookieName, String token, long maxAge){
        ResponseCookie cookie = ResponseCookie.from(cookieName, token)
                .httpOnly(true)
                .secure(jwtProperties.isCookieSecure())
                .sameSite(jwtProperties.getCookieSameSite())
                .maxAge(maxAge)
                .sameSite(jwtProperties.getCookieSameSite()) // or Strict / None
                .build();
        return cookie.toString();
    }

    public URI createGithubLoginUri() {
        return UriComponentsBuilder.fromUriString(GITHUB_AUTHORIZE_URL)
                .queryParam("client_id", githubOAuthProperties.getClientId())
                .queryParam("redirect_uri", githubOAuthProperties.getRedirectUri())
                .queryParam("scope", githubOAuthProperties.getScope())
                .build()
                .toUri();
    }

    @Transactional
    public TokenCookieResponse loginWithGithub(String code) {
        String githubAccessToken = githubOAuthClient.exchangeCodeForAccessToken(code);
        GithubUserResponse githubUser = githubOAuthClient.fetchUser(githubAccessToken);
        String email = githubUser.email() == null
                ? githubOAuthClient.fetchPrimaryVerifiedEmail(githubAccessToken).orElse(null)
                : githubUser.email();

        User user = userRepository.findByGithubId(githubUser.id())
                .map(existingUser -> {
                    existingUser.updateGithubProfile(githubUser.login(), email, githubAccessToken, githubUser.avatarUrl());
                    return existingUser;
                })
                .orElseGet(() -> userRepository.save(User.builder()
                        .githubId(githubUser.id())
                        .username(githubUser.login())
                        .email(email)
                        .accessToken(githubAccessToken)
                        .avatarUrl(githubUser.avatarUrl())
                        .build()));

        // 토큰 생성
        String accessToken = jwtTokenProvider.createToken(
                user.getId(),
                jwtProperties.getAccessTokenExpirationMillis());
        String refreshToken = jwtTokenProvider.createToken(
                user.getId(),
                jwtProperties.getRefreshTokenExpirationMillis());

        // 토큰을 쿠키로 가공하여 반환
        return new TokenCookieResponse(
                createCookieString("accessToken", accessToken, jwtProperties.getAccessTokenExpirationMillis()),
                createCookieString("refreshToken", refreshToken, jwtProperties.getRefreshTokenExpirationMillis())
        );
    }
}
