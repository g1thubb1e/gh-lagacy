package com.ssafy.githubble.domain.profile.repository;

import com.ssafy.githubble.domain.profile.domain.GithubContributionCalendar;
import com.ssafy.githubble.domain.profile.domain.GithubProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ContributionCalendarRepository extends JpaRepository<GithubProfile, Long> {

    Optional<GithubContributionCalendar> findTopByProfileOrderByUpdatedAtDesc(GithubProfile profile);
}
