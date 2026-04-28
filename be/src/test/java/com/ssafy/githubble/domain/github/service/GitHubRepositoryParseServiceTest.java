package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.dto.external.GitHubContentApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubTreeApiResponse;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GitHubRepositoryParseServiceTest {

    private GitHubApiClient gitHubApiClient;
    private GitHubRepositoryParseService service;

    @BeforeEach
    void setUp() {
        gitHubApiClient = mock(GitHubApiClient.class);
        service = new GitHubRepositoryParseService(gitHubApiClient);
    }

    @Test
    void parseRepository() {
        when(gitHubApiClient.getRepository("spring-projects", "spring-boot"))
                .thenReturn(repository());
        when(gitHubApiClient.getLanguages("spring-projects", "spring-boot"))
                .thenReturn(Map.of("Java", 1000L, "Kotlin", 100L));
        when(gitHubApiClient.getTree("spring-projects", "spring-boot", "main"))
                .thenReturn(tree(false));
        when(gitHubApiClient.getReadme("spring-projects", "spring-boot"))
                .thenReturn(Optional.of(readme("# Spring Boot")));

        ParsedRepositoryResponse response = service.parse("spring-projects", "spring-boot");

        assertThat(response.fullName()).isEqualTo("spring-projects/spring-boot");
        assertThat(response.defaultBranch()).isEqualTo("main");
        assertThat(response.primaryLanguage()).isEqualTo("Java");
        assertThat(response.languages()).containsEntry("Java", 1000L);
        assertThat(response.readme().content()).isEqualTo("# Spring Boot");
        assertThat(response.treeFiles()).extracting("path")
                .contains("build.gradle", "Dockerfile", ".github/workflows/ci.yml", "src/main/java/App.java");
        assertThat(response.configFiles()).extracting("path")
                .contains("build.gradle", "Dockerfile", ".github/workflows/ci.yml");
        assertThat(response.warnings()).isEmpty();
    }

    @Test
    void parseRepositoryWithoutReadme() {
        when(gitHubApiClient.getRepository("owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages("owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree("owner", "repo", "main")).thenReturn(tree(false));
        when(gitHubApiClient.getReadme("owner", "repo")).thenReturn(Optional.empty());

        ParsedRepositoryResponse response = service.parse("owner", "repo");

        assertThat(response.readme()).isNull();
        assertThat(response.warnings()).contains("README 파일을 찾을 수 없습니다.");
    }

    @Test
    void parseRepositoryWithTruncatedTree() {
        when(gitHubApiClient.getRepository("owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages("owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree("owner", "repo", "main")).thenReturn(tree(true));
        when(gitHubApiClient.getReadme("owner", "repo")).thenReturn(Optional.empty());

        ParsedRepositoryResponse response = service.parse("owner", "repo");

        assertThat(response.treeTruncated()).isTrue();
    }

    @Test
    void parseRepositoryWithInvalidReadmeContent() {
        when(gitHubApiClient.getRepository("owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages("owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree("owner", "repo", "main")).thenReturn(tree(false));
        when(gitHubApiClient.getReadme("owner", "repo"))
                .thenReturn(Optional.of(new GitHubContentApiResponse(
                        "README.md",
                        "README.md",
                        "sha",
                        10L,
                        "file",
                        "base64",
                        "not-base64",
                        null,
                        "https://github.com/owner/repo/blob/main/README.md"
                )));

        ParsedRepositoryResponse response = service.parse("owner", "repo");

        assertThat(response.readme().content()).isNull();
        assertThat(response.warnings()).contains("README 파일을 디코딩하지 못했습니다.");
    }

    @Test
    void parseRepositoryWithBlankOwner() {
        assertThatThrownBy(() -> service.parse(" ", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.INVALID_INPUT);
    }

    private GitHubRepositoryApiResponse repository() {
        return new GitHubRepositoryApiResponse(
                "spring-boot",
                "spring-projects/spring-boot",
                "https://github.com/spring-projects/spring-boot",
                "Spring Boot",
                "main",
                "Java",
                10L,
                2L,
                3L
        );
    }

    private GitHubTreeApiResponse tree(boolean truncated) {
        return new GitHubTreeApiResponse(
                "sha",
                "url",
                List.of(
                        new GitHubTreeApiResponse.TreeItem("build.gradle", "100644", "blob", "sha1", 100L, "url"),
                        new GitHubTreeApiResponse.TreeItem("Dockerfile", "100644", "blob", "sha2", 20L, "url"),
                        new GitHubTreeApiResponse.TreeItem(".github/workflows/ci.yml", "100644", "blob", "sha3", 30L, "url"),
                        new GitHubTreeApiResponse.TreeItem("src/main/java/App.java", "100644", "blob", "sha4", 40L, "url"),
                        new GitHubTreeApiResponse.TreeItem("src/main/java", "040000", "tree", "sha5", null, "url")
                ),
                truncated
        );
    }

    private GitHubContentApiResponse readme(String content) {
        String encoded = Base64.getEncoder().encodeToString(content.getBytes(StandardCharsets.UTF_8));
        return new GitHubContentApiResponse(
                "README.md",
                "README.md",
                "sha",
                10L,
                "file",
                "base64",
                encoded,
                null,
                "https://github.com/spring-projects/spring-boot/blob/main/README.md"
        );
    }
}
