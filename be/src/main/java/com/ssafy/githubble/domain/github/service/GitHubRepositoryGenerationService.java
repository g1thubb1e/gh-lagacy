package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.github.client.GitDiagramClient;
import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.domain.GitHubRepositorySummary;
import com.ssafy.githubble.domain.github.domain.GitHubRepositoryEntity;
import com.ssafy.githubble.domain.github.domain.enums.GenerationJobEvent;
import com.ssafy.githubble.domain.github.domain.enums.GenerationJobStep;
import com.ssafy.githubble.domain.github.dto.external.GitDiagramStreamEvent;
import com.ssafy.githubble.domain.github.dto.external.GitHubBranchApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.repository.GitHubRepositorySummaryRepository;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryRepository;
import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.etc.JobManager;
import com.ssafy.githubble.global.exception.BusinessException;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class GitHubRepositoryGenerationService {

    private final GitHubApiClient gitHubApiClient;
    private final GitDiagramClient gitDiagramClient;
    private final GithubAccessTokenProvider githubAccessTokenProvider;

    private final GitHubRepositoryParseService gitHubRepositoryParseService;
    private final JobManager jobManager;

    private final GitHubRepositorySummaryRepository gitHubRepositoryDiagramRepository;
    private final GitHubRepositoryRepository gitHubRepositoryRepository;

    private final ExecutorService executor = Executors.newFixedThreadPool(4);

    public SseEmitter subscribeSSE(String jobId, SseEmitter emitter){
        jobManager.register(jobId, emitter);

        emitter.onCompletion(() -> {
            jobManager.remove(jobId, emitter);
        });

        emitter.onTimeout(() -> {
            jobManager.remove(jobId, emitter);
            emitter.complete();
        });

        emitter.onError(e -> {
            jobManager.remove(jobId, emitter);
        });

        return emitter;
    }

    public void generate(Long appuserId, String owner, String repo) {
        String jobId = owner + "/" + repo;
        if(!jobManager.startGeneration(jobId)) {
            log.info("already running job for {}/{}", owner, repo);
            return;
        }
        executor.execute(() -> {
            try {
                String commitSha = getDefaultBranchLatestCommitSha(appuserId, owner, repo);
                String githubAccessToken = githubAccessTokenProvider.getGithubAccessToken(appuserId);
                runSequential(appuserId, owner, repo, commitSha, jobId, githubAccessToken);
            } catch (Exception e) {
                Throwable cause = e instanceof CompletionException && e.getCause() != null ? e.getCause() : e;
                log.error("repository generation failed for {}/{}: {}", owner, repo, cause.getMessage(), cause);
                jobManager.send(jobId, GenerationJobEvent.ERROR_OCCURRED, "작업 중 오류가 발생했습니다.\n" + cause.getMessage());
            } finally {
                jobManager.complete(jobId);
            }
        });
    }

    // 아직 사용 안함, 나중에 성능개선용
    private void runParallel(Long appuserId, String owner, String repo, String commitSha, String jobId,
                             String githubAccessToken) {
        CompletableFuture<Void> parseFuture = CompletableFuture.runAsync(() -> {
            //gitHubRepositoryParseService.parse(appuserId, owner, repo);
            // TODO: 허니의 코드
        }, executor);

        CompletableFuture<Void> aiFuture = CompletableFuture.runAsync(() -> {
            List<GitDiagramStreamEvent> events = gitDiagramClient
                    .requestSetup(owner, repo, githubAccessToken, commitSha);
            String explanation = extractExplanation(events);
            List<String> techStacks = extractTechStacks(events);
            // TODO: TechStack 작업 완료되면 팔로업
            // TODO: explanation, techStacks 저장 로직에 전달
        }, executor);

        CompletableFuture.allOf(parseFuture, aiFuture).join();
    }

    private void runSequential(Long appuserId, String owner, String repo, String commitSha, String jobId,
                               String githubAccessToken) {
        // 레포 파싱
        log.info("parsing start for {}/{}", owner, repo);
        jobManager.send(jobId, GenerationJobEvent.STEP_STARTED, "github 파싱 작업 시작");
        gitHubRepositoryParseService.parse(appuserId, owner, repo);
        GitHubRepositoryEntity gitHubRepositoryEntity = gitHubRepositoryRepository
                .findByOwnerLoginIgnoreCaseAndRepoNameIgnoreCase(owner, repo)
                        .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "정보가 존재하지 않는 레포지토리입니다."));
        jobManager.jobCompleted(
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.PARSING, "github 파싱 작업 완료");

        log.info("diagram generation start for {}/{}", owner, repo);
        // gitdiagram 관련 작업
        jobManager.send(jobId, GenerationJobEvent.STEP_STARTED, "다이어그램 생성 작업 시작");
        jobManager.send(jobId, GenerationJobEvent.STEP_STARTED, "설명 생성 작업 시작");
        // jobManager.send(jobId, GenerationJobEvent.STEP_STARTED), "테크 스택 생성 작업 시작");
        
        // API 호출 종료되었으니 다이어그램은 생성 종료
        List<GitDiagramStreamEvent> events = gitDiagramClient.requestSetup(owner, repo, githubAccessToken, commitSha);
        jobManager.jobCompleted(
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.DIAGRAM, "다이어그램 생성 작업 완료");
        log.info("Saving explanation and tech stack for {}/{}", owner, repo);
        // 설명 데이터 저장
        String explanation = extractExplanation(events);
        saveExplanation(gitHubRepositoryEntity, explanation);
        jobManager.jobCompleted(
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.EXPLANATION, "설명 생성 작업 완료");
        if(jobManager.completeCheck(jobId)){
            jobManager.send(jobId, GenerationJobEvent.JOB_COMPLETED, "전체 작업 완료");
            jobManager.complete(jobId);
        }
        
        List<String> techStacks = extractTechStacks(events);
        // TODO: techStacks 저장
        // jobManager.send(jobId, GenerationJobEvent.STEP_COMPLETED), "테크 스택 생성 작업 완료");
    }

    private void saveExplanation(GitHubRepositoryEntity repository, String explanation) {
        GitHubRepositorySummary summary = gitHubRepositoryDiagramRepository
                .findFirstByRepositoryRepoIdOrderByCreatedAtDesc(repository.getRepoId())
                .map(existingSummary -> {
                    existingSummary.updateExplanation(explanation);
                    return existingSummary;
                })
                .orElseGet(() -> new GitHubRepositorySummary(repository, explanation));

        gitHubRepositoryDiagramRepository.save(summary);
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
