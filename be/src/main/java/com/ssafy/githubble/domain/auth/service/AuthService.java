package com.ssafy.githubble.domain.auth.service;

import com.ssafy.githubble.domain.auth.client.GithubOAuthClient;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import com.ssafy.githubble.global.properties.GithubOAuthProperties;
import com.ssafy.githubble.global.properties.JwtProperties;
import com.ssafy.githubble.domain.auth.domain.User;
import com.ssafy.githubble.domain.auth.dto.GithubUserResponse;
import com.ssafy.githubble.domain.auth.dto.TokenCookieResponse;
import com.ssafy.githubble.domain.auth.jwt.JwtTokenProvider;
import com.ssafy.githubble.domain.auth.repository.UserRepository;
import jakarta.servlet.http.Cookie;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.time.Duration;
import java.util.Arrays;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final GithubOAuthClient githubOAuthClient;
    private final JwtTokenProvider jwtTokenProvider;
    private final GithubOAuthProperties githubOAuthProperties;
    private final JwtProperties jwtProperties;

    public String createCookieString(String cookieName, String token, long maxAge){
        ResponseCookie cookie = ResponseCookie.from(cookieName, token)
                .httpOnly(true)
                .secure(jwtProperties.isCookieSecure())
                .sameSite(jwtProperties.getCookieSameSite())
                .path("/")
                .maxAge(Duration.ofMillis(maxAge))
                .build();
        return cookie.toString();
    }

    public String expireCookieString(String cookieName) {
        return createCookieString(cookieName, "", 0);
    }

    @Transactional
    protected User saveUser(GithubUserResponse githubUser, String email, String githubAccessToken){
        String githubId = String.valueOf(githubUser.id());
        User user = userRepository.findByGithubId(githubId)
                .map(existingUser -> {
                    existingUser.updateGithubProfile(githubUser.login(), email, githubAccessToken, githubUser.avatarUrl());
                    return existingUser;
                })
                .orElseGet(() -> userRepository.save(User.builder()
                        .githubId(githubId)
                        .username(githubUser.login())
                        .email(email)
                        .githubAccessToken(githubAccessToken)
                        .avatarUrl(githubUser.avatarUrl())
                        .build()));
        return user;
    }

    public URI createGithubLoginUri() {
        return UriComponentsBuilder.fromUriString(githubOAuthProperties.getAuthorizeUrl())
                .queryParam("client_id", githubOAuthProperties.getClientId())
                .queryParam("redirect_uri", githubOAuthProperties.getRedirectUri())
                .queryParam("scope", githubOAuthProperties.getScope())
                .build()
                .toUri();
    }

    public TokenCookieResponse loginWithGithub(String code) {
        String githubAccessToken = githubOAuthClient.exchangeCodeForAccessToken(code);
        GithubUserResponse githubUser = githubOAuthClient.fetchUser(githubAccessToken);
        String email = githubUser.email() == null
                ? githubOAuthClient.fetchPrimaryVerifiedEmail(githubAccessToken).orElse(null)
                : githubUser.email();

        User user = saveUser(githubUser, email, githubAccessToken);

        // 토큰 생성
        String accessToken = jwtTokenProvider.createToken(
                user.getAppUserId().toString(),
                jwtProperties.getAccessTokenExpirationMillis());
        String refreshToken = jwtTokenProvider.createToken(
                user.getAppUserId().toString(),
                jwtProperties.getRefreshTokenExpirationMillis());

        // 토큰을 쿠키로 가공하여 반환
        return new TokenCookieResponse(
                createCookieString("accessToken", accessToken, jwtProperties.getAccessTokenExpirationMillis()),
                createCookieString("refreshToken", refreshToken, jwtProperties.getRefreshTokenExpirationMillis())
        );
    }

    public String refreshAccessToken(Cookie[] cookies) {
        if (cookies == null)
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요.");

        String refreshToken = Arrays.stream(cookies)
                .filter(cookie -> "refreshToken".equals(cookie.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));

        if (!jwtTokenProvider.validateToken(refreshToken))
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요.");

        String userId = jwtTokenProvider.getContent(refreshToken);
        String accessToken = jwtTokenProvider.createToken(userId, jwtProperties.getAccessTokenExpirationMillis());
        return createCookieString("accessToken", accessToken, jwtProperties.getAccessTokenExpirationMillis());
    }
}
