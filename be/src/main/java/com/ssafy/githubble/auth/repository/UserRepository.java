package com.ssafy.githubble.auth.repository;

import com.ssafy.githubble.auth.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, String> {
}
