package com.ssafy.githubble.domain.github.client;

import com.ssafy.githubble.domain.github.dto.external.GitHubContentApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubBranchApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubTreeApiResponse;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class GitHubApiClient {

    private static final Pattern LAST_PAGE_PATTERN = Pattern.compile("[?&]page=(\\d+)[^>]*>\\s*;\\s*rel=\\\"last\\\"");

    private final WebClient githubWebClient;

    public GitHubApiClient(WebClient githubWebClient) {
        this.githubWebClient = githubWebClient;
    }

    public GitHubRepositoryApiResponse getRepository(String githubAccessToken, String owner, String repo) {
        return githubWebClient.get()
                .uri("/repos/{owner}/{repo}", owner, repo)
                .headers(headers -> headers.setBearerAuth(githubAccessToken))
                .retrieve()
                .bodyToMono(GitHubRepositoryApiResponse.class)
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    // 브랜치의 가장 최근 커밋 가져오는 API
    public GitHubBranchApiResponse getBranch(String githubAccessToken, String owner, String repo, String branch) {
        return githubWebClient.get()
                .uri("/repos/{owner}/{repo}/branches/{branch}", owner, repo, branch)
                .headers(headers -> headers.setBearerAuth(githubAccessToken))
                .retrieve()
                .bodyToMono(GitHubBranchApiResponse.class)
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    public Map<String, Long> getLanguages(String githubAccessToken, String owner, String repo) {
        return githubWebClient.get()
                .uri("/repos/{owner}/{repo}/languages", owner, repo)
                .headers(headers -> headers.setBearerAuth(githubAccessToken))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Long>>() {
                })
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    public long countOpenPullRequests(String githubAccessToken, String owner, String repo) {
        ResponseEntity<List<Map<String, Object>>> response = githubWebClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/repos/{owner}/{repo}/pulls")
                        .queryParam("state", "open")
                        .queryParam("per_page", "1")
                        .build(owner, repo))
                .headers(headers -> headers.setBearerAuth(githubAccessToken))
                .retrieve()
                .toEntity(new ParameterizedTypeReference<List<Map<String, Object>>>() {
                })
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();

        if (response == null) {
            return 0L;
        }

        long lastPage = extractLastPage(response.getHeaders());
        if (lastPage >= 0L) {
            return lastPage;
        }

        List<Map<String, Object>> body = response.getBody();
        return body == null ? 0L : body.size();
    }

    private long extractLastPage(HttpHeaders headers) {
        String link = headers.getFirst(HttpHeaders.LINK);
        if (link == null || link.isBlank()) {
            return -1L;
        }

        Matcher matcher = LAST_PAGE_PATTERN.matcher(link);
        if (!matcher.find()) {
            return -1L;
        }

        return Long.parseLong(matcher.group(1));
    }

    public GitHubTreeApiResponse getTree(String githubAccessToken, String owner, String repo, String branch) {
        return githubWebClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/repos/{owner}/{repo}/git/trees/{branch}")
                        .queryParam("recursive", "1")
                        .build(owner, repo, branch))
                .headers(headers -> headers.setBearerAuth(githubAccessToken))
                .retrieve()
                .bodyToMono(GitHubTreeApiResponse.class)
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
    }

    public Optional<GitHubContentApiResponse> getReadme(String githubAccessToken, String owner, String repo) {
        try {
            GitHubContentApiResponse response = githubWebClient.get()
                    .uri("/repos/{owner}/{repo}/readme", owner, repo)
                    .headers(headers -> headers.setBearerAuth(githubAccessToken))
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

    public GitHubContentApiResponse getContent(String githubAccessToken, String owner, String repo, String path, String ref) {
        return githubWebClient.get()
                .uri(uriBuilder -> {
                    var builder = uriBuilder.path("/repos/{owner}/{repo}/contents/{path}");
                    if (ref != null && !ref.isBlank()) {
                        builder.queryParam("ref", ref);
                    }
                    return builder.build(owner, repo, path);
                })
                .headers(headers -> {
                    headers.setBearerAuth(githubAccessToken);
                    headers.set(HttpHeaders.ACCEPT, "application/vnd.github.object+json");
                })
                .retrieve()
                .bodyToMono(GitHubContentApiResponse.class)
                .onErrorMap(WebClientResponseException.class, this::toBusinessException)
                .block();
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
