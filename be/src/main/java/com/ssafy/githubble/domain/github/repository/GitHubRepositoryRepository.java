package com.ssafy.githubble.domain.github.repository;

import com.ssafy.githubble.domain.github.entity.GitHubRepositoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GitHubRepositoryRepository extends JpaRepository<GitHubRepositoryEntity, Long> {

    Optional<GitHubRepositoryEntity> findByGithubRepoId(Long githubRepoId);

    Optional<GitHubRepositoryEntity> findByOwnerLoginIgnoreCaseAndRepoNameIgnoreCase(String ownerLogin, String repoName);
}
