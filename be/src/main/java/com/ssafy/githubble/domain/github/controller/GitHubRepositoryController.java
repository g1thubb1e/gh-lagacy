package com.ssafy.githubble.domain.github.controller;

import com.ssafy.githubble.domain.github.dto.request.GitHubRepositoryParseRequest;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.domain.github.service.GitHubRepositoryParseService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/github")
public class GitHubRepositoryController {

    private final GitHubRepositoryParseService gitHubRepositoryParseService;

    public GitHubRepositoryController(GitHubRepositoryParseService gitHubRepositoryParseService) {
        this.gitHubRepositoryParseService = gitHubRepositoryParseService;
    }

    @PostMapping("/repositories/parse")
    public ResponseEntity<ApiResult<ParsedRepositoryResponse>> parseRepository(
            @Valid @RequestBody GitHubRepositoryParseRequest request
    ) {
        ParsedRepositoryResponse response = gitHubRepositoryParseService.parse(request.owner(), request.repo());
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }
}
