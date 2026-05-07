package com.ssafy.githubble.domain.github.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(
        name = "github_file_content_cache",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_github_file_content_cache_repo_ref_path", columnNames = {"repo_id", "ref", "path"})
        }
)
@Getter
@NoArgsConstructor
public class GitHubFileContentCache {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "file_content_cache_id")
    private Long fileContentCacheId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "repo_id", nullable = false)
    private GitHubRepositoryEntity repository;

    @Column(name = "owner_login", nullable = false, length = 255)
    private String ownerLogin;

    @Column(name = "repo_name", nullable = false, length = 255)
    private String repoName;

    @Column(name = "ref", length = 255)
    private String ref;

    @Column(name = "path", nullable = false, columnDefinition = "text")
    private String path;

    @Column(name = "file_name", length = 255)
    private String fileName;

    @Column(name = "file_extension", length = 50)
    private String fileExtension;

    @Column(name = "sha", nullable = false, length = 64)
    private String sha;

    @Column(name = "type", nullable = false, length = 30)
    private String type;

    @Column(name = "size")
    private Long size;

    @Column(name = "encoding", length = 50)
    private String encoding;

    @Column(name = "content", columnDefinition = "text")
    private String content;

    @Column(name = "content_available", nullable = false)
    private Boolean contentAvailable;

    @Column(name = "content_encoded", nullable = false)
    private Boolean contentEncoded;

    @Column(name = "is_binary", nullable = false)
    private Boolean binary;

    @Column(name = "unavailable_reason", length = 50)
    private String unavailableReason;

    @Column(name = "git_url", columnDefinition = "text")
    private String gitUrl;

    @Column(name = "html_url", columnDefinition = "text")
    private String htmlUrl;

    @Column(name = "download_url", columnDefinition = "text")
    private String downloadUrl;

    @Column(name = "fetched_at", nullable = false)
    private LocalDateTime fetchedAt;

    @Column(name = "last_accessed_at", nullable = false)
    private LocalDateTime lastAccessedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @Column(name = "file_content_cache_uuid", nullable = false, unique = true)
    private UUID fileContentCacheUuid;

    public GitHubFileContentCache(GitHubRepositoryEntity repository, String ownerLogin, String repoName, String ref,
                                  String path, String fileName, String fileExtension, String sha, String type,
                                  Long size, String encoding, String content, Boolean contentAvailable,
                                  Boolean contentEncoded, Boolean binary, String unavailableReason, String gitUrl,
                                  String htmlUrl, String downloadUrl) {
        this.repository = repository;
        this.ownerLogin = ownerLogin;
        this.repoName = repoName;
        this.ref = ref;
        this.path = path;
        this.fileName = fileName;
        this.fileExtension = fileExtension;
        this.sha = sha;
        this.type = type;
        this.size = size;
        this.encoding = encoding;
        this.content = content;
        this.contentAvailable = contentAvailable;
        this.contentEncoded = contentEncoded;
        this.binary = binary;
        this.unavailableReason = unavailableReason;
        this.gitUrl = gitUrl;
        this.htmlUrl = htmlUrl;
        this.downloadUrl = downloadUrl;
    }

    public void refresh(GitHubFileContentCache source) {
        this.fileName = source.fileName;
        this.fileExtension = source.fileExtension;
        this.sha = source.sha;
        this.type = source.type;
        this.size = source.size;
        this.encoding = source.encoding;
        this.content = source.content;
        this.contentAvailable = source.contentAvailable;
        this.contentEncoded = source.contentEncoded;
        this.binary = source.binary;
        this.unavailableReason = source.unavailableReason;
        this.gitUrl = source.gitUrl;
        this.htmlUrl = source.htmlUrl;
        this.downloadUrl = source.downloadUrl;
        LocalDateTime now = LocalDateTime.now();
        this.fetchedAt = now;
        this.lastAccessedAt = now;
    }

    public void touch() {
        this.lastAccessedAt = LocalDateTime.now();
    }

    public void markValidatedUnchanged() {
        LocalDateTime now = LocalDateTime.now();
        this.fetchedAt = now;
        this.lastAccessedAt = now;
        this.updatedAt = now;
    }

    @PrePersist
    void prePersist() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
        this.fetchedAt = now;
        this.lastAccessedAt = now;
        if (this.fileContentCacheUuid == null) {
            this.fileContentCacheUuid = UUID.randomUUID();
        }
    }

    @PreUpdate
    void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
