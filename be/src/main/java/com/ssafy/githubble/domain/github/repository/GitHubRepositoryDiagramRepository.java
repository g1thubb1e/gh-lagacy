package com.ssafy.githubble.domain.github.repository;

import com.ssafy.githubble.domain.github.domain.GitHubRepositoryDiagram;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GitHubRepositoryDiagramRepository extends JpaRepository<GitHubRepositoryDiagram, Long> {

    List<GitHubRepositoryDiagram> findByRepositoryRepoId(Long repoId);
}
