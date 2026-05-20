package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.github.client.GitDiagramClient;
import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.domain.GitHubRepositorySummary;
import com.ssafy.githubble.domain.github.domain.GitHubRepositoryEntity;
import com.ssafy.githubble.domain.github.domain.GitHubRepositoryTechStackMapping;
import com.ssafy.githubble.domain.github.domain.enums.GenerationJobEvent;
import com.ssafy.githubble.domain.github.domain.enums.GenerationJobStep;
import com.ssafy.githubble.domain.github.dto.external.GitDiagramStreamEvent;
import com.ssafy.githubble.domain.github.dto.external.GitHubBranchApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.repository.GitHubRepositorySummaryRepository;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryTechStackMappingRepository;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryRepository;
import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
import com.ssafy.githubble.domain.profile.domain.TechStack;
import com.ssafy.githubble.domain.profile.repository.TechStackRepository;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.etc.JobManager;
import com.ssafy.githubble.global.exception.BusinessException;
import jakarta.annotation.PreDestroy;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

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
    private final GitHubRepositoryTechStackMappingRepository gitHubRepositoryTechStackMappingRepository;
    private final TechStackRepository techStackRepository;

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
                if(jobManager.completeCheck(jobId)){
                    jobManager.send(jobId, GenerationJobEvent.JOB_COMPLETED, "전체 작업 완료");
                    jobManager.complete(jobId);
                }
            } catch (Exception e) {
                Throwable cause = e instanceof CompletionException && e.getCause() != null ? e.getCause() : e;
                log.error("repository generation failed for {}/{}: {}", owner, repo, cause.getMessage(), cause);
                jobManager.send(jobId, GenerationJobEvent.ERROR_OCCURRED, "작업 중 오류가 발생하여 비정상 종료합니다.\n" + cause.getMessage());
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
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.PARSING);

        log.info("diagram generation start for {}/{}", owner, repo);
        Optional<GitHubRepositorySummary> summary = gitHubRepositoryDiagramRepository
                .findByRepositoryRepoId(gitHubRepositoryEntity.getRepoId());
        // gitdiagram 관련 작업
        jobManager.send(jobId, GenerationJobEvent.STEP_STARTED, "다이어그램 생성 작업 시작");
        jobManager.send(jobId, GenerationJobEvent.STEP_STARTED, "설명 생성 작업 시작");
        jobManager.send(jobId, GenerationJobEvent.STEP_STARTED, "테크 스택 생성 작업 시작");
        if(summary.isPresent()){
            jobManager.jobCompleted(
                    jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.DIAGRAM);
            jobManager.jobCompleted(
                    jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.EXPLANATION);
            jobManager.jobCompleted(
                    jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.RAG);
            jobManager.jobCompleted(
                    jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.TECH_STACK);
            return;
        }

        // API 호출 종료되었으니 다이어그램은 생성 종료
        List<GitDiagramStreamEvent> events = gitDiagramClient.requestSetup(owner, repo, githubAccessToken, commitSha);
        log.info(
                "GitDiagram events collected for {}/{}: commitSha={}, eventCount={}, statuses={}, reason={}",
                owner,
                repo,
                commitSha,
                events.size(),
                events.stream().map(GitDiagramStreamEvent::status).toList(),
                "Tracing AI stream result before existing save flow; no branching is changed by this log"
        );
        jobManager.jobCompleted(
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.DIAGRAM);

        // 설명 데이터 저장
        log.info("Saving explanation for {}/{}", owner, repo);
        String explanation = extractExplanation(events);
        log.info(
                "GitDiagram explanation extracted for {}/{}: present={}, length={}, reason={}",
                owner,
                repo,
                explanation != null && !explanation.isBlank(),
                explanation == null ? 0 : explanation.length(),
                "Tracing whether an explanation event existed before the existing persistence call"
        );
        saveExplanation(gitHubRepositoryEntity, explanation);
        jobManager.jobCompleted(
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.EXPLANATION);

        // 테그 스택 데이터 저장
        log.info("Saving tech stack for {}/{}", owner, repo);
        List<String> techStacks = extractTechStacks(events);
        log.info(
                "GitDiagram tech stacks extracted for {}/{}: count={}, values={}, reason={}",
                owner,
                repo,
                techStacks.size(),
                techStacks,
                "Tracing whether a tech_stack event existed before the existing persistence call"
        );
        saveTechStacks(gitHubRepositoryEntity, techStacks);
        jobManager.jobCompleted(
                jobId, GenerationJobEvent.STEP_COMPLETED, GenerationJobStep.TECH_STACK);
    }

    private void saveExplanation(GitHubRepositoryEntity repository, String explanation) {
        log.info(
                "Persisting repository explanation: repoId={}, explanationPresent={}, explanationLength={}, reason={}",
                repository.getRepoId(),
                explanation != null && !explanation.isBlank(),
                explanation == null ? 0 : explanation.length(),
                "Tracing existing summary upsert input without changing null/blank handling"
        );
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

    private void saveTechStacks(GitHubRepositoryEntity repository, List<String> techStackNames) {
        List<String> distinctTechStackNames = techStackNames.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(name -> !name.isBlank())
                .distinct()
                .toList();

        // 넣을 테크 스택들의 ID를 테이블에서 가져와 id를 set으로 저장
        List<TechStack> receivedTechStacks = techStackRepository.findAllByNameIn(distinctTechStackNames);
        log.info(
                "Resolving tech stack mappings: repoId={}, requestedCount={}, distinctCount={}, resolvedCount={}, requestedNames={}, reason={}",
                repository.getRepoId(),
                techStackNames.size(),
                distinctTechStackNames.size(),
                receivedTechStacks.size(),
                distinctTechStackNames,
                "Tracing existing tech stack mapping upsert inputs without changing mapping behavior"
        );
        Set<Long> receivedTechStackIds = receivedTechStacks.stream()
                .map(TechStack::getTechstackId)
                .collect(Collectors.toSet());

        // 이미 존재하는 매핑 정보를 리스트로 가져온 뒤, id 들은 집합으로 변경
        List<GitHubRepositoryTechStackMapping> existingMappings =
                gitHubRepositoryTechStackMappingRepository.findByRepositoryRepoId(repository.getRepoId());
        Set<Long> existingTechStackIds = existingMappings.stream()
                .map(mapping -> mapping.getTechStack().getTechstackId())
                .collect(Collectors.toSet());

        // 지워야할 매핑 정보 저장 (넣을 스택 id set 안에 기존 매핑 정보의 id가 없으면 저장)
        List<GitHubRepositoryTechStackMapping> mappingsToDelete = existingMappings.stream()
                .filter(mapping -> !receivedTechStackIds.contains(mapping.getTechStack().getTechstackId()))
                .toList();
        // 넣을 매핑 정보 저장 (새로 받은 스택 id들이 기존 매핑 정보 id 셋에 없으면 저장)
        List<GitHubRepositoryTechStackMapping> mappingsToSave = receivedTechStacks.stream()
                .filter(techStack -> !existingTechStackIds.contains(techStack.getTechstackId()))
                .map(techStack -> new GitHubRepositoryTechStackMapping(repository, techStack))
                .toList();

        log.info(
                "Applying tech stack mapping changes: repoId={}, existingCount={}, deleteCount={}, saveCount={}, reason={}",
                repository.getRepoId(),
                existingMappings.size(),
                mappingsToDelete.size(),
                mappingsToSave.size(),
                "Tracing existing delete/save counts before repository mapping persistence"
        );
        gitHubRepositoryTechStackMappingRepository.deleteAll(mappingsToDelete);
        gitHubRepositoryTechStackMappingRepository.saveAll(mappingsToSave);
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
