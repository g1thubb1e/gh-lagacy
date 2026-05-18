package com.ssafy.githubble.domain.github.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "github_repository_tech_stack_mapping")
@Getter
@NoArgsConstructor
public class GitHubRepositoryTechStackMapping {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "repo_techstack_mapping_id")
    private Long repoTechStackMappingId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "repo_id", nullable = false)
    private GitHubRepositoryEntity repository;

    @Column(name = "techstack_id", nullable = false)
    private Long techStackId;

    @Builder
    public GitHubRepositoryTechStackMapping(GitHubRepositoryEntity repository, Long techStackId) {
        this.repository = repository;
        this.techStackId = techStackId;
    }
}
