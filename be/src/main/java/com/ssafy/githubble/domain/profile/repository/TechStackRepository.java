package com.ssafy.githubble.domain.profile.repository;

import com.ssafy.githubble.domain.profile.domain.TechStack;
import org.springframework.data.jpa.repository.JpaRepository;
import org.w3c.dom.stylesheets.LinkStyle;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface TechStackRepository extends JpaRepository<TechStack, Long> {
    java.util.List<TechStack> findAllByOrderByNameAsc();

    List<TechStack> findAllByTechstackUuidIn(Collection<UUID> techstackUuids);
}
