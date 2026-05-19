package com.ssafy.githubble.domain.github.client;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.githubble.domain.github.dto.external.GitDiagramStreamEvent;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import com.ssafy.githubble.global.properties.AiServerProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.List;
import java.util.Set;
import java.util.function.Consumer;

@Component
@Slf4j
public class GitDiagramClient {

    private static final Set<String> STREAM_STATUSES = Set.of("explanation", "tech_stack", "diagram", "complete");

    private final AiServerProperties aiServerProperties;
    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    public GitDiagramClient(ObjectMapper objectMapper, AiServerProperties aiServerProperties) {
        this.objectMapper = objectMapper;
        this.aiServerProperties = aiServerProperties;
        this.webClient = WebClient.builder()
                .baseUrl(aiServerProperties.getBaseUrl())
                .build();
    }

    public List<GitDiagramStreamEvent> requestSetup(String owner,
                                                    String repo,
                                                    String githubAccessToken,
                                                    String commitSha) {
        return requestSetup(owner, repo, githubAccessToken, commitSha, event -> {
        });
    }

    public List<GitDiagramStreamEvent> requestSetup(String owner,
                                                    String repo,
                                                    String githubAccessToken,
                                                    String commitSha,
                                                    Consumer<GitDiagramStreamEvent> eventConsumer) {
        try {
            log.info(
                    "GitDiagram request prepared: baseUrl={}, path={}, owner={}, repo={}, commitSha={}, reason={}",
                    aiServerProperties.getBaseUrl(),
                    aiServerProperties.getSetupPath(),
                    owner,
                    repo,
                    commitSha,
                    "Tracing external AI generation request boundary without logging credentials"
            );
            List<GitDiagramStreamEvent> events = webClient.post()
                    .uri(aiServerProperties.getSetupPath())
                    .accept(MediaType.TEXT_EVENT_STREAM)
                    .bodyValue(new GitDiagramGenerateRequest(owner, repo, githubAccessToken, commitSha))
                    .retrieve()
                    .bodyToFlux(new ParameterizedTypeReference<ServerSentEvent<String>>() {
                    })
                    .doOnSubscribe(subscription -> log.info(
                            "GitDiagram SSE stream subscribed: baseUrl={}, path={}, repo={}, commitSha={}",
                            aiServerProperties.getBaseUrl(),
                            aiServerProperties.getSetupPath(),
                            repo,
                            commitSha
                    ))
                    .flatMap(serverSentEvent -> {
                        String data = serverSentEvent.data();
                        if (data == null || data.isBlank()) {
                            return reactor.core.publisher.Mono.<String>empty();
                        }
                        log.info("GitDiagram SSE raw data received: {}", data);
                        return reactor.core.publisher.Mono.just(data);
                    })
                    .filter(this::isJsonPayload)
                    .map(this::parseStreamEvent)
                    .filter(this::isSupportedStatus)
                    .doOnNext(this::logStreamEvent)
                    .doOnNext(eventConsumer)
                    .takeUntil(event -> "complete".equals(event.status()))
                    .doOnComplete(() -> log.info("GitDiagram SSE stream completed: repo={}, commitSha={}", repo, commitSha))
                    .doOnError(error -> log.warn("GitDiagram SSE stream failed: repo={}, commitSha={}", repo, commitSha, error))
                    .collectList()
                    .block();
            List<GitDiagramStreamEvent> result = events == null ? List.of() : events;
            log.info(
                    "GitDiagram request finished: owner={}, repo={}, commitSha={}, eventCount={}, statuses={}, reason={}",
                    owner,
                    repo,
                    commitSha,
                    result.size(),
                    result.stream().map(GitDiagramStreamEvent::status).toList(),
                    "Tracing whether the AI stream produced expected milestones before persistence"
            );
            return result;
        } catch (WebClientResponseException e) {
            HttpStatusCode statusCode = e.getStatusCode();
            log.error(
                    "GitDiagram HTTP request failed: baseUrl={}, path={}, repo={}, commitSha={}, status={}, responseBody={}",
                    aiServerProperties.getBaseUrl(),
                    aiServerProperties.getSetupPath(),
                    repo,
                    commitSha,
                    statusCode,
                    e.getResponseBodyAsString(),
                    e
            );
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "외부 AI 서버 요청에 실패했습니다.");
        } catch (RuntimeException e) {
            log.error(
                    "GitDiagram runtime request failed: baseUrl={}, path={}, repo={}, commitSha={}, errorType={}, message={}",
                    aiServerProperties.getBaseUrl(),
                    aiServerProperties.getSetupPath(),
                    repo,
                    commitSha,
                    e.getClass().getName(),
                    e.getMessage(),
                    e
            );
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "외부 AI 서버 요청에 실패했습니다.");
        }
    }

    private boolean isJsonPayload(String data) {
        boolean jsonPayload = data.trim().startsWith("{");
        if (!jsonPayload) {
            log.info("GitDiagram SSE data ignored: non-json payload={}", data);
        }
        return jsonPayload;
    }

    private boolean isSupportedStatus(GitDiagramStreamEvent event) {
        boolean supportedStatus = STREAM_STATUSES.contains(event.status());
        if (!supportedStatus) {
            log.info("GitDiagram SSE event ignored: unsupported status={}, sessionId={}, data={}",
                    event.status(),
                    event.sessionId(),
                    event.data());
        }
        return supportedStatus;
    }

    private GitDiagramStreamEvent parseStreamEvent(String data) {
        try {
            return objectMapper.readValue(data, GitDiagramStreamEvent.class);
        } catch (JsonProcessingException e) {
            log.warn("GitDiagram SSE data parse failed: payload={}, reason={}",
                    data,
                    "Raw payload is logged so GD/BE stream contract issues can be diagnosed without changing handling logic",
                    e);
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "외부 AI 서버 SSE 이벤트를 파싱하지 못했습니다.");
        }
    }

    private void logStreamEvent(GitDiagramStreamEvent event) {
        log.info("GitDiagram SSE event received: status={}, sessionId={}, data={}",
                event.status(),
                event.sessionId(),
                event.data());
    }

    private record GitDiagramGenerateRequest(
            String username,
            String repo,
            String githubPat,
            String commitSha
    ) {
    }

}
