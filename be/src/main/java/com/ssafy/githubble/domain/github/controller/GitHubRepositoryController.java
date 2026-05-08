package com.ssafy.githubble.domain.github.controller;

import com.ssafy.githubble.domain.github.dto.request.GitHubRepositoryParseRequest;
import com.ssafy.githubble.domain.github.dto.request.GitHubRepositorySetupRequest;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.domain.github.service.GitHubRepositoryParseService;
import com.ssafy.githubble.domain.sse.service.SseService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/github")
@Tag(name = "GitHub Repository", description = "로그인 사용자의 GitHub 권한으로 저장소 메타데이터와 구조를 파싱하는 API")
@SecurityRequirement(name = "cookieAuth")
public class GitHubRepositoryController {

    private final GitHubRepositoryParseService gitHubRepositoryParseService;
    private final ExecutorService executor = Executors.newFixedThreadPool(10);
    private final SseService sseService;

    @PostMapping("/setup")
    public ResponseEntity<ApiResult<Void>> startEvent(
            //HttpServletRequest httpServletRequest,
            @Valid @RequestBody GitHubRepositorySetupRequest request
    ){
        //Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        String jobId = request.owner() + "/" + request.repo();
        executor.execute(() -> {
            try {
                sseService.send(jobId, "new job", "작업 시작");

                // 1단계 작업
                System.out.println("1단계");
                // TODO: 데이터 있는지, 갱신 필요한지 확인
                sseService.send(jobId, "step-completed", "파싱 완료");
                // 이후에 프론트가 저장된 데이터를 요청하도록

                // 2단계 작업
                // TODO: 데이터 있는지, 갱신 필요한지 확인, 다이어그램 작업 진행
                System.out.println("2단계");
                sseService.send(jobId, "step-completed", "다이어그램 및 설명 생성 완료");
                // 이후에 프론트가 저장된 데이터를 요청하도록

            } catch (Exception e) {
                System.out.println(e.getMessage());
                sseService.send(jobId, "failed", "작업 중 오류가 발생했습니다.\n" + e.getMessage());
                sseService.complete(jobId);
            }
        });
        return ApiResult.success(SuccessCode.SUCCESS);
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
