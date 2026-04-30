package com.ssafy.githubble.domain.auth.controller;

import com.ssafy.githubble.domain.auth.dto.TokenCookieResponse;
import com.ssafy.githubble.domain.auth.dto.enums.GithubLoginPurpose;
import com.ssafy.githubble.domain.auth.service.AuthService;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.dto.ApiResult;
import com.ssafy.githubble.global.exception.BusinessException;
import com.ssafy.githubble.global.properties.GlobalProperties;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {
    private final GlobalProperties globalProperties;

    private final AuthService authService;

    @GetMapping("/login")
    public ResponseEntity<Void> login() {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(authService.createGithubLoginUri(GithubLoginPurpose.LOGIN))
                .build();
    }

    @GetMapping("/callback")
    public ResponseEntity<?> callback(HttpServletRequest request,
                                         @RequestParam String code,
                                         @RequestParam String state) {
        String[] stateInfo = state.split(":");
        if(stateInfo.length < 2) throw new BusinessException(ErrorCode.FAIL);
        GithubLoginPurpose purpose = GithubLoginPurpose.valueOf(stateInfo[0]);
        String nonce = stateInfo[1];

        if(authService.verifyNonce(nonce) != purpose) throw new BusinessException(ErrorCode.FAIL);

        if(purpose == GithubLoginPurpose.LOGIN){
            TokenCookieResponse tokenCookieResponse = authService.loginWithGithub(code);
            return ResponseEntity.status(HttpStatus.FOUND)
                    .header(HttpHeaders.SET_COOKIE, tokenCookieResponse.accessToken())
                    .header(HttpHeaders.SET_COOKIE, tokenCookieResponse.refreshToken())
                    .location(URI.create(
                            globalProperties.getFeBaseUrl() + globalProperties.getFeLoginSuccessUri()
                    ))
                    .build();
        }
        // 탈퇴인 경우
        authService.recertification(code);
        Long userId = authService.getUserIdFromAccessToken(request.getCookies());
        authService.withdrawal(userId);
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.SET_COOKIE, authService.createCookieString("accessToken", "", 0))
                .header(HttpHeaders.SET_COOKIE, authService.createCookieString("refreshToken", "", 0))
                .location(URI.create(
                        globalProperties.getFeBaseUrl()
                ))
                .build();
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResult<Void>> refresh(HttpServletRequest request) {
        String accessTokenCookie = authService.refreshAccessToken(
                request.getCookies()
        );

        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.SET_COOKIE, accessTokenCookie);

        return ApiResult.success(headers);
    }

    @DeleteMapping("/logout")
    public ResponseEntity<ApiResult<Void>> logout() {
        HttpHeaders headers = new HttpHeaders();
        headers.add(HttpHeaders.SET_COOKIE, authService.createCookieString("accessToken", "", 0));
        headers.add(HttpHeaders.SET_COOKIE, authService.createCookieString("refreshToken", "", 0));
        return ApiResult.success(headers);
    }

    @GetMapping("/withdrawal")
    public ResponseEntity<Void> withdrawal() {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(authService.createGithubLoginUri(GithubLoginPurpose.WITHDRAWAL))
                .build();
    }
}
