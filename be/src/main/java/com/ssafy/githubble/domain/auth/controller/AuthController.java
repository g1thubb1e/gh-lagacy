package com.ssafy.githubble.domain.auth.controller;

import com.ssafy.githubble.domain.auth.dto.TokenCookieResponse;
import com.ssafy.githubble.domain.auth.service.AuthService;
import com.ssafy.githubble.global.properties.GlobalProperties;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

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
    public void login(HttpServletResponse response) throws IOException {
        response.sendRedirect(authService.createGithubLoginUri().toString());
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
}
