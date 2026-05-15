package com.ssafy.githubble.domain.profile.repository;

import com.ssafy.githubble.domain.profile.domain.TechStack;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TechStackRepository extends JpaRepository<TechStack, Long> {
    java.util.List<TechStack> findAllByOrderByNameAsc();
}
