package com.ssafy.githubble.domain.github.repository;

import com.ssafy.githubble.domain.github.domain.GitHubRepositoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface GitHubRepositoryRepository extends JpaRepository<GitHubRepositoryEntity, Long> {

    Optional<GitHubRepositoryEntity> findByGithubRepoId(Long githubRepoId);

    Optional<GitHubRepositoryEntity> findByRepoUuid(UUID repoUuid);

    Optional<GitHubRepositoryEntity> findByOwnerLoginIgnoreCaseAndRepoNameIgnoreCase(String ownerLogin, String repoName);
}
