package com.ssafy.githubble.domain.profile.controller;

import com.ssafy.githubble.domain.profile.dto.ProfileResponse;
import com.ssafy.githubble.domain.profile.service.ProfileService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("v1/profiles")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;

    @GetMapping("/{username}")
    public ResponseEntity<ApiResult<ProfileResponse>> getProfile(
            HttpServletRequest request,
            @PathVariable String username
    ) {
        Long appuserId = (Long) request.getAttribute("appuserId");
        ProfileResponse response = profileService.getProfile(appuserId, username);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }
}

/**
 * 회원가입 후 랜딩 페이지 들어가면
 * 기술 스택 설정하는 Sth
 * 이후에 깃허브 내 랜딩 페이지 뜨기
 */
