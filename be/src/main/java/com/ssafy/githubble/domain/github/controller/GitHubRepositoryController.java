package com.ssafy.githubble.domain.github.controller;

import com.ssafy.githubble.domain.github.dto.request.GitHubRepositoryParseRequest;
import com.ssafy.githubble.domain.github.dto.request.GitHubRepositorySetupRequest;
import com.ssafy.githubble.domain.github.dto.response.GitDiagramResponse;
import com.ssafy.githubble.domain.github.dto.response.GitHubFileContentResponse;
import com.ssafy.githubble.domain.github.dto.response.GitHubFileSearchResponse;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.domain.github.service.GitHubRepositoryParseService;
import com.ssafy.githubble.domain.github.service.GitHubRepositoryService;
import com.ssafy.githubble.domain.github.service.GitHubRepositorySetupService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/github")
@Tag(name = "GitHub Repository", description = "로그인 사용자의 GitHub 권한으로 저장소 메타데이터와 구조를 파싱하는 API")
@SecurityRequirement(name = "cookieAuth")
public class GitHubRepositoryController {

    private final GitHubRepositoryService gitHubRepositoryService;
    private final GitHubRepositoryParseService gitHubRepositoryParseService;
    private final GitHubRepositorySetupService gitHubRepositorySetupService;

    @PostMapping("/setup")
    public ResponseEntity<ApiResult<Void>> startEvent(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody GitHubRepositorySetupRequest request
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        gitHubRepositorySetupService.setup(appuserId, request.owner(), request.repo());
        return ApiResult.success(SuccessCode.SUCCESS);
    }

    @Operation(
            summary = "Get repository diagram",
            description = "Returns diagram data stored in S3 at owner/repo.json."
    )
    @GetMapping("/{owner}/{repo}/diagram")
    public ResponseEntity<ApiResult<GitDiagramResponse>> getDiagram(
            @PathVariable String owner,
            @PathVariable String repo
    ) {
        GitDiagramResponse response = gitHubRepositoryService.getDiagram(owner, repo);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(
            summary = "GitHub 저장소 파싱",
            description = "owner/repo를 입력받아 로그인 사용자의 GitHub access token으로 public 저장소 메타데이터, 언어, 트리, README, 설정 파일 목록을 수집합니다."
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

    @Operation(
            summary = "GitHub 파일 내용 조회",
            description = "public 저장소의 path 필수, ref 선택 값으로 단일 파일 내용을 조회합니다. 디렉터리 path는 GITHUB_CONTENT_IS_DIRECTORY 오류로 처리합니다."
    )
    @GetMapping("/repositories/{owner}/{repo}/contents")
    public ResponseEntity<ApiResult<GitHubFileContentResponse>> getFileContent(
            HttpServletRequest httpServletRequest,
            @PathVariable String owner,
            @PathVariable String repo,
            @RequestParam String path,
            @RequestParam(required = false) String ref
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        GitHubFileContentResponse response = gitHubRepositoryParseService.getFileContent(appuserId, owner, repo, path, ref);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(
            summary = "GitHub 파일 검색",
            description = "public 저장소의 query 필수, ref 선택 값으로 파일명을 검색합니다. query에 /가 있으면 정확한 path로, 없으면 파일명으로 검색합니다. 후보가 정확히 하나이면 파일 내용도 함께 반환합니다."
    )
    @GetMapping("/repositories/{owner}/{repo}/files/search")
    public ResponseEntity<ApiResult<GitHubFileSearchResponse>> searchFiles(
            HttpServletRequest httpServletRequest,
            @PathVariable String owner,
            @PathVariable String repo,
            @RequestParam String query,
            @RequestParam(required = false) String ref
    ) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        GitHubFileSearchResponse response = gitHubRepositoryParseService.searchFiles(appuserId, owner, repo, query, ref);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }
}
