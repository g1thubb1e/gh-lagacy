package com.ssafy.githubble.domain.profile.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Getter
@Builder
@Table(name = "github_profile")
@AllArgsConstructor
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GithubProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "gitprofile_id")
    private Long gitprofileId;

    @Column(name = "appuser_id")
    private Long appuserId;

    @Column(name = "github_id")
    private String githubId;

    @Column
    private String name;

    @Column(name = "github_avatar_url")
    private String githubAvatarUrl;

    @Column
    private String type;

    @Column
    private String company;

    @Column
    private String blog;

    @Column
    private String location;

    @Column
    private String email;

    @Column
    private String bio;

    @Column(name = "public_repos_count")
    private Integer publicReposCount;

    @Column
    private LocalDateTime createdAt;

    @Column(name = "commit_year")
    private Short commitYear;

    @Column(name = "gitprofile_uuid", nullable = false, unique = true)
    private String gitprofileUuid;

    @PrePersist
    public void generateId() {
        this.gitprofileUuid = UUID.randomUUID().toString();
    }
}
