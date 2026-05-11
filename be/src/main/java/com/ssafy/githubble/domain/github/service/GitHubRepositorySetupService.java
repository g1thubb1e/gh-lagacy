package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.github.client.GitDiagramClient;
import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.domain.GitHubRepositoryDiagram;
import com.ssafy.githubble.domain.github.domain.GitHubRepositoryEntity;
import com.ssafy.githubble.domain.github.dto.external.GitDiagramStreamEvent;
import com.ssafy.githubble.domain.github.dto.external.GitHubBranchApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryDiagramRepository;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryRepository;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class GitHubRepositorySetupService {

    private final GitHubApiClient gitHubApiClient;
    private final GitDiagramClient gitDiagramClient;
    private final GithubAccessTokenProvider githubAccessTokenProvider;

    private final GitHubRepositoryParseService gitHubRepositoryParseService;
    private final SseService sseService;

    private final GitHubRepositoryDiagramRepository gitHubRepositoryDiagramRepository;
    private final GitHubRepositoryRepository gitHubRepositoryRepository;

    private final ExecutorService executor = Executors.newFixedThreadPool(4);

    public void setup(Long appuserId, String owner, String repo) {
        String jobId = owner + "/" + repo;
        executor.execute(() -> {
            try {
                sseService.send(jobId, "new job", "작업 시작");
                String commitSha = getDefaultBranchLatestCommitSha(appuserId, owner, repo);
                sseService.send(jobId, "step-completed", "기본 브랜치 최신 커밋 확인 완료");
                String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
                //runParallel(appuserId, owner, repo, commitSha, jobId, githubAccessToken);
                runSequential(appuserId, owner, repo, commitSha, jobId, githubAccessToken);

                sseService.send(jobId, "completed", "전체 작업이 완료되었습니다.");
            } catch (Exception e) {
                Throwable cause = e instanceof CompletionException && e.getCause() != null ? e.getCause() : e;
                sseService.send(jobId, "failed", "작업 중 오류가 발생했습니다.\n" + cause.getMessage());
            } finally {
                sseService.complete(jobId);
            }
        });
    }

    // 아직 사용 안함, 나중에 성능개선용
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
            String explanation = extractExplanation(events);
            List<String> techStacks = extractTechStacks(events);
            // TODO: TechStack 작업 완료되면 팔로업

            sseService.send(jobId, "step-completed", "다이어그램 및 설명 생성 완료");
            // TODO: explanation, techStacks 저장 로직에 전달
        }, executor);

        CompletableFuture.allOf(parseFuture, aiFuture).join();
    }

    private void runSequential(Long appuserId, String owner, String repo, String commitSha, String jobId,
                               String githubAccessToken) {
        // 레포 파싱
        gitHubRepositoryParseService.parse(appuserId, owner, repo);
        GitHubRepositoryEntity gitHubRepositoryEntity = gitHubRepositoryRepository
                .findByOwnerLoginIgnoreCaseAndRepoNameIgnoreCase(owner, repo)
                        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "정보가 존재하지 않는 레포지토리입니다."));
        sseService.send(jobId, "step-completed", "파싱 완료");
        // 다이어그램 제작
        List<GitDiagramStreamEvent> events = gitDiagramClient.requestSetup(owner, repo, githubAccessToken, commitSha);
        String explanation = extractExplanation(events);
        List<String> techStacks = extractTechStacks(events);
        // TODO: techStacks 저장
        gitHubRepositoryDiagramRepository.save(new GitHubRepositoryDiagram(gitHubRepositoryEntity, explanation));
        sseService.send(jobId, "step-completed", "다이어그램 및 설명 생성 완료");
    }

    private String extractExplanation(List<GitDiagramStreamEvent> events) {
        return events.stream()
                .filter(event -> "explanation".equals(event.status()))
                .map(GitDiagramStreamEvent::data)
                .filter(data -> data != null)
                .map(data -> data.get("explanation"))
                .filter(String.class::isInstance)
                .map(String.class::cast)
                .findFirst()
                .orElse(null);
    }

    private List<String> extractTechStacks(List<GitDiagramStreamEvent> events) {
        return events.stream()
                .filter(event -> "tech_stack".equals(event.status()))
                .map(GitDiagramStreamEvent::data)
                .filter(data -> data != null)
                .map(data -> data.get("tech_stacks"))
                .filter(List.class::isInstance)
                .map(List.class::cast)
                .findFirst()
                .map(this::toStringList)
                .orElseGet(List::of);
    }

    private List<String> toStringList(List<?> values) {
        List<String> result = new ArrayList<>();
        for (Object value : values) {
            if (value != null) {
                result.add(value.toString());
            }
        }
        return result;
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
