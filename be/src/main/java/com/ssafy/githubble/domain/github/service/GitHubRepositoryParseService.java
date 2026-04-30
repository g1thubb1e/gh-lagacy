package com.ssafy.githubble.domain.github.service;

import com.ssafy.githubble.domain.auth.domain.User;
import com.ssafy.githubble.domain.auth.repository.UserRepository;
import com.ssafy.githubble.domain.github.client.GitHubApiClient;
import com.ssafy.githubble.domain.github.dto.external.GitHubContentApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubRepositoryApiResponse;
import com.ssafy.githubble.domain.github.dto.external.GitHubTreeApiResponse;
import com.ssafy.githubble.domain.github.dto.response.GitHubConfigFile;
import com.ssafy.githubble.domain.github.dto.response.GitHubReadmeInfo;
import com.ssafy.githubble.domain.github.dto.response.GitHubTreeFile;
import com.ssafy.githubble.domain.github.dto.response.ParsedRepositoryResponse;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@Service
public class GitHubRepositoryParseService {

    private static final String DEPENDENCY = "DEPENDENCY";
    private static final String INFRA = "INFRA";
    private static final String CONFIG = "CONFIG";

    private final GitHubApiClient gitHubApiClient;
    private final UserRepository userRepository;

    public GitHubRepositoryParseService(GitHubApiClient gitHubApiClient, UserRepository userRepository) {
        this.gitHubApiClient = gitHubApiClient;
        this.userRepository = userRepository;
    }

    public ParsedRepositoryResponse parse(String userId, String owner, String repo) {
        validate(owner, repo);
        String githubAccessToken = getGithubAccessToken(userId);

        GitHubRepositoryApiResponse repository = gitHubApiClient.getRepository(githubAccessToken, owner, repo);
        Map<String, Long> languages = gitHubApiClient.getLanguages(githubAccessToken, owner, repo);
        GitHubTreeApiResponse tree = gitHubApiClient.getTree(githubAccessToken, owner, repo, repository.defaultBranch());

        List<String> warnings = new ArrayList<>();
        GitHubReadmeInfo readme = parseReadme(githubAccessToken, owner, repo, warnings);
        List<GitHubTreeFile> treeFiles = parseTreeFiles(tree);
        List<GitHubConfigFile> configFiles = parseConfigFiles(treeFiles);

        return new ParsedRepositoryResponse(
                owner,
                repo,
                repository.fullName(),
                repository.htmlUrl(),
                repository.description(),
                repository.defaultBranch(),
                repository.language(),
                repository.stargazersCount(),
                repository.forksCount(),
                repository.openIssuesCount(),
                languages == null ? Map.of() : languages,
                tree != null && tree.truncated(),
                treeFiles,
                readme,
                configFiles,
                warnings,
                LocalDateTime.now()
        );
    }

    private void validate(String owner, String repo) {
        if (owner == null || owner.isBlank() || repo == null || repo.isBlank()) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
    }

    private String getGithubAccessToken(String userId) {
        if (userId == null || userId.isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요.");
        }

        Integer parsedUserId;
        try {
            parsedUserId = Integer.valueOf(userId);
        } catch (NumberFormatException e) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요.");
        }

        User user = userRepository.findById(parsedUserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED, "다시 로그인해주세요."));
        String githubAccessToken = user.getGithubAccessToken();
        if (githubAccessToken == null || githubAccessToken.isBlank()) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED, "GitHub 재로그인이 필요합니다.");
        }
        return githubAccessToken;
    }

    private GitHubReadmeInfo parseReadme(String githubAccessToken, String owner, String repo, List<String> warnings) {
        Optional<GitHubContentApiResponse> readmeResponse = gitHubApiClient.getReadme(githubAccessToken, owner, repo);
        if (readmeResponse.isEmpty()) {
            warnings.add("README 파일을 찾을 수 없습니다.");
            return null;
        }

        GitHubContentApiResponse readme = readmeResponse.get();
        try {
            String content = readme.content() == null ? "" : readme.content().replace("\n", "");
            String decoded = new String(Base64.getDecoder().decode(content), StandardCharsets.UTF_8);
            return new GitHubReadmeInfo(readme.path(), decoded, readme.encoding());
        } catch (IllegalArgumentException e) {
            warnings.add("README 파일을 디코딩하지 못했습니다.");
            return new GitHubReadmeInfo(readme.path(), null, readme.encoding());
        }
    }

    private List<GitHubTreeFile> parseTreeFiles(GitHubTreeApiResponse tree) {
        if (tree == null || tree.tree() == null) {
            return List.of();
        }

        return tree.tree().stream()
                .map(item -> new GitHubTreeFile(
                        item.path(),
                        item.type(),
                        item.size(),
                        extractExtension(item.path())
                ))
                .toList();
    }

    private List<GitHubConfigFile> parseConfigFiles(List<GitHubTreeFile> treeFiles) {
        return treeFiles.stream()
                .filter(file -> "blob".equals(file.type()))
                .map(file -> toConfigFile(file.path()))
                .flatMap(Optional::stream)
                .toList();
    }

    private Optional<GitHubConfigFile> toConfigFile(String path) {
        if (path == null || path.isBlank()) {
            return Optional.empty();
        }

        String normalized = path.toLowerCase(Locale.ROOT);
        String fileName = fileName(normalized);

        if (isDependencyFile(fileName)) {
            return Optional.of(new GitHubConfigFile(path, DEPENDENCY));
        }
        if (isInfraFile(normalized, fileName)) {
            return Optional.of(new GitHubConfigFile(path, INFRA));
        }
        if (isConfigFile(fileName)) {
            return Optional.of(new GitHubConfigFile(path, CONFIG));
        }
        return Optional.empty();
    }

    private boolean isDependencyFile(String fileName) {
        return List.of(
                "package.json",
                "package-lock.json",
                "yarn.lock",
                "pnpm-lock.yaml",
                "build.gradle",
                "build.gradle.kts",
                "settings.gradle",
                "pom.xml",
                "requirements.txt",
                "pyproject.toml",
                "poetry.lock",
                "go.mod",
                "cargo.toml"
        ).contains(fileName);
    }

    private boolean isInfraFile(String path, String fileName) {
        return fileName.equals("dockerfile")
                || fileName.equals("docker-compose.yml")
                || fileName.equals("docker-compose.yaml")
                || path.startsWith(".github/workflows/") && (path.endsWith(".yml") || path.endsWith(".yaml"))
                || path.startsWith("k8s/") && (path.endsWith(".yml") || path.endsWith(".yaml"));
    }

    private boolean isConfigFile(String fileName) {
        return fileName.equals("application.yml")
                || fileName.equals("application.yaml")
                || fileName.equals("application.properties")
                || fileName.equals("tsconfig.json")
                || fileName.startsWith("vite.config.")
                || fileName.startsWith("next.config.")
                || fileName.startsWith("eslint.config.");
    }

    private String fileName(String path) {
        int index = path.lastIndexOf('/');
        if (index < 0) {
            return path;
        }
        return path.substring(index + 1);
    }

    private String extractExtension(String path) {
        if (path == null) {
            return null;
        }
        String fileName = fileName(path);
        int index = fileName.lastIndexOf('.');
        if (index < 0 || index == fileName.length() - 1) {
            return null;
        }
        return fileName.substring(index + 1);
    }
}
