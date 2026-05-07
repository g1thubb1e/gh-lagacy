package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.auth.domain.User;
import com.ssafy.githubble.domain.auth.repository.UserRepository;
import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.dto.external.GitHubContentApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubTreeApiResponse;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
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
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

// GitHub 레포지토리 파싱 서비스의 정상/예외 흐름을 검증하는 테스트
class GitHubRepositoryParseServiceTest {

    private static final Long APPUSER_ID = 1L;
    private static final String GITHUB_ACCESS_TOKEN = "test-github-access-token";

    private GitHubApiClient gitHubApiClient;
    private GithubAccessTokenProvider githubAccessTokenProvider;
    private GitHubRepositoryParseService service;

    @BeforeEach
    void setUp() {
        gitHubApiClient = mock(GitHubApiClient.class);
        githubAccessTokenProvider = mock(GithubAccessTokenProvider.class);
        service = new GitHubRepositoryParseService(gitHubApiClient, githubAccessTokenProvider);
    }

    // 로그인 사용자의 GitHub 토큰으로 레포지토리 파싱
    @Test
    void parseRepositoryWithLoginUserGithubAccessToken() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot"))
                .thenReturn(repository());
        when(gitHubApiClient.getLanguages(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot"))
                .thenReturn(Map.of("Java", 1000L, "Kotlin", 100L));
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot", "main"))
                .thenReturn(tree(false));
        when(gitHubApiClient.getReadme(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot"))
                .thenReturn(Optional.of(readme("# Spring Boot")));

        ParsedRepositoryResponse response = service.parse(APPUSER_ID, "spring-projects", "spring-boot");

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

        verify(gitHubApiClient).getRepository(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot");
        verify(gitHubApiClient).getLanguages(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot");
        verify(gitHubApiClient).getTree(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot", "main");
        verify(gitHubApiClient).getReadme(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot");
    }

    // README 없는 레포지토리 파싱
    @Test
    void parseRepositoryWithoutReadme() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "owner", "repo", "main")).thenReturn(tree(false));
        when(gitHubApiClient.getReadme(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Optional.empty());

        ParsedRepositoryResponse response = service.parse(APPUSER_ID, "owner", "repo");

        assertThat(response.readme()).isNull();
        assertThat(response.warnings()).contains("README 파일을 찾을 수 없습니다.");
    }

    // GitHub 파일 트리가 잘린 레포지토리 파싱
    @Test
    void parseRepositoryWithTruncatedTree() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "owner", "repo", "main")).thenReturn(tree(true));
        when(gitHubApiClient.getReadme(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Optional.empty());

        ParsedRepositoryResponse response = service.parse(APPUSER_ID, "owner", "repo");

        assertThat(response.treeTruncated()).isTrue();
    }

    // README 내용 디코딩 실패 시 경고 포함 파싱
    @Test
    void parseRepositoryWithInvalidReadmeContent() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "owner", "repo", "main")).thenReturn(tree(false));
        when(gitHubApiClient.getReadme(GITHUB_ACCESS_TOKEN, "owner", "repo"))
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

        ParsedRepositoryResponse response = service.parse(APPUSER_ID, "owner", "repo");

        assertThat(response.readme().content()).isNull();
        assertThat(response.warnings()).contains("README 파일을 디코딩하지 못했습니다.");
    }

    // owner 값이 비어 있을 때 입력 오류 검증
    @Test
    void parseRepositoryWithBlankOwner() {
        assertThatThrownBy(() -> service.parse(APPUSER_ID, " ", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.INVALID_INPUT);
    }

    // 인증 사용자 ID가 없을 때 인증 오류 검증
    @Test
    void parseRepositoryWithoutAuthenticatedUserId() {
        when(githubAccessTokenProvider.getGithubAccessToken(null))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));

        assertThatThrownBy(() -> service.parse(null, "owner", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    // 저장된 사용자가 없을 때 인증 오류 검증
    @Test
    void parseRepositoryWithoutSavedUser() {
        when(githubAccessTokenProvider.getGithubAccessToken(APPUSER_ID))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));
        assertThatThrownBy(() -> service.parse(APPUSER_ID, "owner", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    // GitHub access token이 없을 때 인증 오류 검증
    @Test
    void parseRepositoryWithoutGithubAccessToken() {
        when(githubAccessTokenProvider.getGithubAccessToken(APPUSER_ID))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "GitHub 재로그인이 필요합니다."));
        assertThatThrownBy(() -> service.parse(APPUSER_ID, "owner", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    private void givenGithubAccessToken(String githubAccessToken) {
        when(githubAccessTokenProvider.getGithubAccessToken(APPUSER_ID))
                .thenReturn(githubAccessToken);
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
