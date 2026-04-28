package com.ssafy.githubble.domain.github.client;

import com.ssafy.githubble.domain.github.dto.external.GitHubContentApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubTreeApiResponse;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.Map;
import java.util.Optional;

@Component
public class GitHubApiClient {

    private final WebClient githubWebClient;

    public GitHubApiClient(WebClient githubWebClient) {
        this.githubWebClient = githubWebClient;
    }

    public GitHubRepositoryApiResponse getRepository(String owner, String repo) {
        return githubWebClient.get()
                .uri("/repos/{owner}/{repo}", owner, repo)
                .retrieve()
                .bodyToMono(GitHubRepositoryApiResponse.class)
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    public Map<String, Long> getLanguages(String owner, String repo) {
        return githubWebClient.get()
                .uri("/repos/{owner}/{repo}/languages", owner, repo)
                .retrieve()
                .bodyToMono(new org.springframework.core.ParameterizedTypeReference<Map<String, Long>>() {
                })
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    public GitHubTreeApiResponse getTree(String owner, String repo, String branch) {
        return githubWebClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/repos/{owner}/{repo}/git/trees/{branch}")
                        .queryParam("recursive", "1")
                        .build(owner, repo, branch))
                .retrieve()
                .bodyToMono(GitHubTreeApiResponse.class)
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    public Optional<GitHubContentApiResponse> getReadme(String owner, String repo) {
        try {
            GitHubContentApiResponse response = githubWebClient.get()
                    .uri("/repos/{owner}/{repo}/readme", owner, repo)
                    .retrieve()
                    .bodyToMono(GitHubContentApiResponse.class)
                    .block();

            return Optional.ofNullable(response);
        } catch (WebClientResponseException.NotFound e) {
            return Optional.empty();
        } catch (WebClientResponseException e) {
            throw toBusinessException(e);
        }
    }

    private BusinessException toBusinessException(WebClientResponseException e) {
        if (e.getStatusCode().value() == 404) {
            return new BusinessException(ErrorCode.NOT_FOUND);
        }
        if (e.getStatusCode().value() == 401 || e.getStatusCode().value() == 403) {
            return new BusinessException(ErrorCode.EXTERNAL_API_UNAUTHORIZED);
        }
        return new BusinessException(ErrorCode.EXTERNAL_API_ERROR);
    }
}
