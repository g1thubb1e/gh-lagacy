package com.ssafy.githubble.domain.auth.controller;

import com.ssafy.githubble.domain.auth.dto.TokenCookieResponse;
import com.ssafy.githubble.domain.auth.service.AuthService;
import com.ssafy.githubble.global.dto.ApiResult;
import com.ssafy.githubble.global.properties.GlobalProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.net.URI;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {
    private final GlobalProperties globalProperties;
    private static final String FRONTEND_CALLBACK_URL = "http://localhost:5173/auth/callback";

    private final AuthService authService;

    @GetMapping("/login")
    public ResponseEntity<Void> login(HttpServletResponse response) throws IOException {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(authService.createGithubLoginUri())
                .build();
    }

    @GetMapping("/callback")
    public ResponseEntity<Void> callback(@RequestParam String code) {
        TokenCookieResponse tokenCookieResponse = authService.loginWithGithub(code);
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.SET_COOKIE, tokenCookieResponse.accessToken())
                .header(HttpHeaders.SET_COOKIE, tokenCookieResponse.refreshToken())
                .location(URI.create(
                        globalProperties.getFeBaseUrl() + globalProperties.getFeLoginSuccessUri()
                ))
                .build();
    }

    @PostMapping("refresh")
    public ResponseEntity<ApiResult<Void>> refresh(HttpServletRequest request) {
        String accessTokenCookie = authService.refreshAccessToken(
                request.getCookies()
        );

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, accessTokenCookie)
                .body(new ApiResult<>("SUCCESS", "요청이 성공", null));
    }

    @DeleteMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authService.createCookieString("accessToken", "", 0))
                .header(HttpHeaders.SET_COOKIE, authService.createCookieString("refreshToken", "", 0))
                .build();
    }
}
