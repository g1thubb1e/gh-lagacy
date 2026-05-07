package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.dto.external.GitHubContentApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubTreeApiResponse;
import com.ssafy.githubble.domain.github.dto.response.GitHubFileContentResponse;
import com.ssafy.githubble.domain.github.dto.response.GitHubFileSearchResponse;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.domain.github.entity.GitHubFileContentCache;
import com.ssafy.githubble.domain.github.entity.GitHubRepositoryEntity;
import com.ssafy.githubble.domain.github.repository.GitHubFileContentCacheRepository;
import com.ssafy.githubble.domain.github.repository.GitHubRepositoryRepository;
import com.ssafy.githubble.domain.github.support.GithubAccessTokenProvider;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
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

class GitHubRepositoryParseServiceTest {

    private static final Long APPUSER_ID = 1L;
    private static final String GITHUB_ACCESS_TOKEN="test-g...oken";

    private GitHubApiClient gitHubApiClient;
    private GithubAccessTokenProvider githubAccessTokenProvider;
    private GitHubRepositoryRepository gitHubRepositoryRepository;
    private GitHubFileContentCacheRepository gitHubFileContentCacheRepository;
    private GitHubRepositoryParseService service;

    @BeforeEach
    void setUp() {
        gitHubApiClient = mock(GitHubApiClient.class);
        githubAccessTokenProvider = mock(GithubAccessTokenProvider.class);
        gitHubRepositoryRepository = mock(GitHubRepositoryRepository.class);
        gitHubFileContentCacheRepository = mock(GitHubFileContentCacheRepository.class);
        service = new GitHubRepositoryParseService(
                gitHubApiClient,
                githubAccessTokenProvider,
                gitHubRepositoryRepository,
                gitHubFileContentCacheRepository
        );
        when(gitHubRepositoryRepository.save(org.mockito.ArgumentMatchers.any(GitHubRepositoryEntity.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(gitHubFileContentCacheRepository.save(org.mockito.ArgumentMatchers.any(GitHubFileContentCache.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    @DisplayName("로그인 사용자의 GitHub 토큰으로 저장소를 파싱한다")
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
        assertThat(response.treeFiles()).extracting("sha")
                .contains("sha1", "sha2", "sha3", "sha4");
        assertThat(response.configFiles()).extracting("path")
                .contains("build.gradle", "Dockerfile", ".github/workflows/ci.yml");
        assertThat(response.warnings()).isEmpty();

        verify(gitHubApiClient).getRepository(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot");
        verify(gitHubApiClient).getLanguages(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot");
        verify(gitHubApiClient).getTree(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot", "main");
        verify(gitHubApiClient).getReadme(GITHUB_ACCESS_TOKEN, "spring-projects", "spring-boot");
    }

    @Test
    @DisplayName("README가 없는 저장소는 경고를 포함해 파싱한다")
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

    @Test
    @DisplayName("GitHub 파일 트리가 잘린 경우 treeTruncated를 true로 반환한다")
    void parseRepositoryWithTruncatedTree() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getLanguages(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Map.of());
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "owner", "repo", "main")).thenReturn(tree(true));
        when(gitHubApiClient.getReadme(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(Optional.empty());

        ParsedRepositoryResponse response = service.parse(APPUSER_ID, "owner", "repo");

        assertThat(response.treeTruncated()).isTrue();
    }

    @Test
    @DisplayName("README 내용 디코딩에 실패하면 경고와 null content를 반환한다")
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
                        null,
                        null,
                        "https://github.com/owner/repo/blob/main/README.md"
                )));

        ParsedRepositoryResponse response = service.parse(APPUSER_ID, "owner", "repo");

        assertThat(response.readme().content()).isNull();
        assertThat(response.warnings()).contains("README 파일을 디코딩하지 못했습니다.");
    }

    @Test
    @DisplayName("owner 값이 비어 있으면 입력 오류가 발생한다")
    void parseRepositoryWithBlankOwner() {
        assertThatThrownBy(() -> service.parse(APPUSER_ID, " ", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.INVALID_INPUT);
    }

    @Test
    @DisplayName("인증 사용자 ID가 없으면 인증 오류가 발생한다")
    void parseRepositoryWithoutAuthenticatedUserId() {
        when(githubAccessTokenProvider.getGithubAccessToken(null))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));

        assertThatThrownBy(() -> service.parse(null, "owner", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    @Test
    @DisplayName("저장된 사용자가 없으면 인증 오류가 발생한다")
    void parseRepositoryWithoutSavedUser() {
        when(githubAccessTokenProvider.getGithubAccessToken(APPUSER_ID))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));

        assertThatThrownBy(() -> service.parse(APPUSER_ID, "owner", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    @Test
    @DisplayName("GitHub access token이 없으면 인증 오류가 발생한다")
    void parseRepositoryWithoutGithubAccessToken() {
        when(githubAccessTokenProvider.getGithubAccessToken(APPUSER_ID))
                .thenThrow(new BusinessException(ErrorCode.UNAUTHORIZED, "GitHub 재로그인이 필요합니다."));

        assertThatThrownBy(() -> service.parse(APPUSER_ID, "owner", "repo"))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.UNAUTHORIZED);
    }

    @Test
    @DisplayName("base64 텍스트 파일 내용을 디코딩하고 캐시에 저장한다")
    void getFileContentDecodesBase64TextFileAndStoresCache() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getContent(GITHUB_ACCESS_TOKEN, "owner", "repo", "src/App.java", "main"))
                .thenReturn(content("src/App.java", "class App {}", "file-sha", 12L));
        when(gitHubFileContentCacheRepository.findByRepositoryRepoIdAndSha(null, "file-sha"))
                .thenReturn(Optional.empty());

        GitHubFileContentResponse response = service.getFileContent(APPUSER_ID, "owner", "repo", "src/App.java", null);

        assertThat(response.content()).isEqualTo("class App {}");
        assertThat(response.contentAvailable()).isTrue();
        assertThat(response.cached()).isFalse();
        verify(gitHubFileContentCacheRepository).save(org.mockito.ArgumentMatchers.any(GitHubFileContentCache.class));
    }

    @Test
    @DisplayName("파일 내용 조회 시 디렉터리 경로는 전용 오류가 발생한다")
    void getFileContentRejectsDirectoryPath() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getContent(GITHUB_ACCESS_TOKEN, "owner", "repo", "src", "main"))
                .thenReturn(new GitHubContentApiResponse(
                        "src",
                        "src",
                        "dir-sha",
                        null,
                        "dir",
                        null,
                        null,
                        null,
                        null,
                        null,
                        "https://github.com/owner/repo/tree/main/src"
                ));

        assertThatThrownBy(() -> service.getFileContent(APPUSER_ID, "owner", "repo", "src", null))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.GITHUB_CONTENT_IS_DIRECTORY);
    }

    @Test
    @DisplayName("private 저장소 파일 내용 조회는 지원하지 않는다는 오류가 발생한다")
    void getFileContentRejectsPrivateRepository() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(privateRepository());

        assertThatThrownBy(() -> service.getFileContent(APPUSER_ID, "owner", "repo", "README.md", null))
                .isInstanceOf(BusinessException.class)
                .extracting("errorCode")
                .isEqualTo(ErrorCode.GITHUB_PRIVATE_REPOSITORY_NOT_SUPPORTED);
    }

    @Test
    @DisplayName("큰 파일은 contentAvailable false와 사유를 반환한다")
    void getFileContentReturnsUnavailableForLargeFile() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getContent(GITHUB_ACCESS_TOKEN, "owner", "repo", "large.log", "main"))
                .thenReturn(new GitHubContentApiResponse(
                        "large.log",
                        "large.log",
                        "large-sha",
                        2L * 1024L * 1024L,
                        "file",
                        "none",
                        "",
                        "url",
                        "git-url",
                        "download-url",
                        "html-url"
                ));
        when(gitHubFileContentCacheRepository.findByRepositoryRepoIdAndSha(null, "large-sha"))
                .thenReturn(Optional.empty());

        GitHubFileContentResponse response = service.getFileContent(APPUSER_ID, "owner", "repo", "large.log", null);

        assertThat(response.contentAvailable()).isFalse();
        assertThat(response.unavailableReason()).isEqualTo("FILE_TOO_LARGE");
    }

    @Test
    @DisplayName("파일명 검색 결과가 여러 개이면 후보 목록만 반환한다")
    void searchFilesByNameReturnsMultipleMatchesWithoutContent() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "owner", "repo", "main"))
                .thenReturn(treeWithDuplicateFileNames());

        GitHubFileSearchResponse response = service.searchFiles(APPUSER_ID, "owner", "repo", "Dockerfile", null);

        assertThat(response.matches()).hasSize(2);
        assertThat(response.singleMatchContent()).isNull();
    }

    @Test
    @DisplayName("경로 검색 결과가 하나이면 파일 내용까지 반환한다")
    void searchFilesByPathReturnsSingleMatchWithContent() {
        givenGithubAccessToken(GITHUB_ACCESS_TOKEN);
        when(gitHubApiClient.getRepository(GITHUB_ACCESS_TOKEN, "owner", "repo")).thenReturn(repository());
        when(gitHubApiClient.getTree(GITHUB_ACCESS_TOKEN, "owner", "repo", "main"))
                .thenReturn(treeWithDuplicateFileNames());
        when(gitHubApiClient.getContent(GITHUB_ACCESS_TOKEN, "owner", "repo", "be/Dockerfile", "main"))
                .thenReturn(content("be/Dockerfile", "FROM eclipse-temurin:21", "docker-sha", 22L));
        when(gitHubFileContentCacheRepository.findByRepositoryRepoIdAndSha(null, "docker-sha"))
                .thenReturn(Optional.empty());

        GitHubFileSearchResponse response = service.searchFiles(APPUSER_ID, "owner", "repo", "be/Dockerfile", null);

        assertThat(response.matches()).hasSize(1);
        assertThat(response.singleMatchContent().content()).isEqualTo("FROM eclipse-temurin:21");
    }

    private void givenGithubAccessToken(String githubAccessToken) {
        when(githubAccessTokenProvider.getGithubAccessToken(APPUSER_ID))
                .thenReturn(githubAccessToken);
    }

    private GitHubRepositoryApiResponse repository() {
        return new GitHubRepositoryApiResponse(
                100L,
                "spring-boot",
                "spring-projects/spring-boot",
                "https://github.com/spring-projects/spring-boot",
                "Spring Boot",
                "main",
                "Java",
                false,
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

    private GitHubRepositoryApiResponse privateRepository() {
        return new GitHubRepositoryApiResponse(
                200L,
                "repo",
                "owner/repo",
                "https://github.com/owner/repo",
                "Private Repo",
                "main",
                "Java",
                true,
                1L,
                1L,
                1L
        );
    }

    private GitHubTreeApiResponse treeWithDuplicateFileNames() {
        return new GitHubTreeApiResponse(
                "sha",
                "url",
                List.of(
                        new GitHubTreeApiResponse.TreeItem("Dockerfile", "100644", "blob", "sha1", 100L, "url1"),
                        new GitHubTreeApiResponse.TreeItem("be/Dockerfile", "100644", "blob", "sha2", 120L, "url2"),
                        new GitHubTreeApiResponse.TreeItem("be", "040000", "tree", "sha3", null, "url3")
                ),
                false
        );
    }

    private GitHubContentApiResponse content(String path, String content, String sha, Long size) {
        String encoded = Base64.getEncoder().encodeToString(content.getBytes(StandardCharsets.UTF_8));
        String name = path.substring(path.lastIndexOf('/') + 1);
        return new GitHubContentApiResponse(
                name,
                path,
                sha,
                size,
                "file",
                "base64",
                encoded,
                "url",
                "git-url",
                "download-url",
                "html-url"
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
                null,
                null,
                "https://github.com/spring-projects/spring-boot/blob/main/README.md"
        );
    }
}