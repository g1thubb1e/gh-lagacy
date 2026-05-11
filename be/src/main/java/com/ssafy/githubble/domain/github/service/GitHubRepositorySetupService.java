package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.github.client.GitDiagramClient;
import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.dto.external.GitDiagramStreamEvent;
import com.ssafy.githubble.domain.github.dto.external.GitHubBranchApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
import com.ssafy.githubble.domain.sse.service.SseService;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.List;

@Service
@RequiredArgsConstructor
public class GitHubRepositorySetupService {

    private final GitHubApiClient gitHubApiClient;
    private final GithubAccessTokenProvider githubAccessTokenProvider;
    private final GitDiagramClient gitDiagramClient;
    private final SseService sseService;
    private final ExecutorService executor = Executors.newFixedThreadPool(4);

    public void setup(Long appuserId, String owner, String repo) {
        String jobId = owner + "/" + repo;
        executor.execute(() -> {
            try {
                sseService.send(jobId, "new job", "작업 시작");
                String commitSha = getDefaultBranchLatestCommitSha(appuserId, owner, repo);
                sseService.send(jobId, "step-completed", "기본 브랜치 최신 커밋 확인 완료");
                String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
                runParallel(appuserId, owner, repo, commitSha, jobId, githubAccessToken);
                // runSequential(appuserId, owner, repo, commitSha, jobId);

                sseService.send(jobId, "completed", "전체 작업이 완료되었습니다.");
            } catch (Exception e) {
                Throwable cause = e instanceof CompletionException && e.getCause() != null ? e.getCause() : e;
                sseService.send(jobId, "failed", "작업 중 오류가 발생했습니다.\n" + cause.getMessage());
            } finally {
                sseService.complete(jobId);
            }
        });
    }

    private void runParallel(Long appuserId, String owner, String repo, String commitSha, String jobId,
                             String githubAccessToken) {
        CompletableFuture<Void> parseFuture = CompletableFuture.runAsync(() -> {
            //gitHubRepositoryParseService.parse(appuserId, owner, repo);
            // TODO: 허니의 코드
            sseService.send(jobId, "step-completed", "파싱 완료");
        }, executor);

        CompletableFuture<Void> aiFuture = CompletableFuture.runAsync(() -> {
            List<GitDiagramStreamEvent> events = gitDiagramClient
                    .requestSetup(owner, repo, githubAccessToken, commitSha);

            sseService.send(jobId, "step-completed", "다이어그램 및 설명 생성 완료");
            // TODO: 필요 시 events를 저장 로직에 전달
        }, executor);

        CompletableFuture.allOf(parseFuture, aiFuture).join();
    }

    private void runSequential(Long appuserId, String owner, String repo, String commitSha, String jobId,
                               String githubAccessToken) {
        //gitHubRepositoryParseService.parse(appuserId, owner, repo);
        // TODO: 허니의 코드
        sseService.send(jobId, "step-completed", "파싱 완료");

        List<GitDiagramStreamEvent> events = gitDiagramClient.requestSetup(owner, repo, githubAccessToken, commitSha);
        sseService.send(jobId, "step-completed", "다이어그램 및 설명 생성 완료");
        // TODO: 필요 시 events를 저장 로직에 전달
    }

    private String getDefaultBranchLatestCommitSha(Long appuserId, String owner, String repo) {
        String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
        GitHubRepositoryApiResponse repository = gitHubApiClient.getRepository(githubAccessToken, owner, repo);
        GitHubBranchApiResponse branch = gitHubApiClient.getBranch(
                githubAccessToken,
                owner,
                repo,
                repository.defaultBranch()
        );
        if (branch == null || branch.commit() == null || branch.commit().sha() == null || branch.commit().sha().isBlank()) {
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "기본 브랜치의 최신 커밋 SHA를 찾을 수 없습니다.");
        }
        return branch.commit().sha();
    }

    @PreDestroy
    public void shutdown() {
        executor.shutdown();
    }
}
