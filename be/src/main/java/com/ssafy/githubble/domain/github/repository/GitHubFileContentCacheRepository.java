package com.ssafy.githubble.domain.github.repository;

import com.ssafy.githubble.domain.github.entity.GitHubFileContentCache;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GitHubFileContentCacheRepository extends JpaRepository<GitHubFileContentCache, Long> {

    Optional<GitHubFileContentCache> findByRepositoryRepoIdAndSha(Long repoId, String sha);

    Optional<GitHubFileContentCache> findByRepositoryRepoIdAndRefAndPath(Long repoId, String ref, String path);
}
