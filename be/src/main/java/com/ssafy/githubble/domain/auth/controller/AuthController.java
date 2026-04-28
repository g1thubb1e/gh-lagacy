package com.ssafy.githubble.domain.auth.controller;

import com.ssafy.githubble.domain.auth.dto.TokenCookieResponse;
import com.ssafy.githubble.domain.auth.service.AuthService;
import com.ssafy.githubble.global.dto.ApiResult;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @GetMapping("/login")
    public void login(HttpServletResponse response) throws IOException {
        response.sendRedirect(authService.createGithubLoginUri().toString());
    }

    @GetMapping("/callback")
    public ResponseEntity<ApiResult<Void>> callback(@RequestParam String code) {
        TokenCookieResponse tokenCookieResponse = authService.loginWithGithub(code);
        return ApiResult.success();
    }
}
