package com.ssafy.githubble.domain.profile.controller;

import com.ssafy.githubble.domain.profile.dto.ProfileResponse;
import com.ssafy.githubble.domain.profile.service.ProfileService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/profiles")
@RequiredArgsConstructor
@Tag(name = "Profile", description = "GitHub 사용자 프로필 조회 API")
@SecurityRequirement(name = "cookieAuth")
public class ProfileController {

    private final ProfileService profileService;

    @Operation(
            summary = "GitHub 나의 프로필 조회",
            description = "username에 해당하는 GitHub 사용자 프로필을 GitHub API에서 조회하고, 프로필 정보를 저장 또는 갱신한 뒤 반환합니다."
    )
    @GetMapping("/me")
    public ResponseEntity<ApiResult<ProfileResponse>> getMyProfile(
            HttpServletRequest request
    ) {
        Long appuserId = (Long) request.getAttribute("appuserId");
        ProfileResponse response = profileService.getMyProfile(appuserId);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(
            summary = "GitHub 사용자 프로필 조회",
            description = "username에 해당하는 GitHub 사용자 프로필을 GitHub API에서 조회하고, 프로필 정보를 저장 또는 갱신한 뒤 반환합니다."
    )
    @GetMapping("/{username}")
    public ResponseEntity<ApiResult<ProfileResponse>> getProfile(
            HttpServletRequest request,
            @Parameter(description = "조회할 GitHub 사용자명", example = "octocat")
            @PathVariable String username
    ) {
        Long appuserId = (Long) request.getAttribute("appuserId");
        ProfileResponse response = profileService.getProfile(appuserId, username);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }
}
