package com.ssafy.githubble.domain.github.controller;

import com.ssafy.githubble.domain.github.dto.request.GitHubRepositoryParseRequest;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.domain.github.service.GitHubRepositoryParseService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/v1/github")
@Tag(name = "GitHub Repository", description = "로그인 사용자의 GitHub 권한으로 저장소 메타데이터와 구조를 파싱하는 API")
@SecurityRequirement(name = "cookieAuth")
public class GitHubRepositoryController {

    private final GitHubRepositoryParseService gitHubRepositoryParseService;

    public GitHubRepositoryController(GitHubRepositoryParseService gitHubRepositoryParseService) {
        this.gitHubRepositoryParseService = gitHubRepositoryParseService;
    }

    @Operation(
            summary = "GitHub 저장소 파싱",
            description = "owner/repo를 입력받아 로그인 사용자의 GitHub access token으로 저장소 메타데이터, 언어, 트리, README, 설정 파일 목록을 수집합니다."
    )
    @PostMapping("/repositories/parse")
    public ResponseEntity<ApiResult<ParsedRepositoryResponse>> parseRepository(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody GitHubRepositoryParseRequest request
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        ParsedRepositoryResponse response = gitHubRepositoryParseService.parse(appuserId, request.owner(), request.repo());
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }
}
