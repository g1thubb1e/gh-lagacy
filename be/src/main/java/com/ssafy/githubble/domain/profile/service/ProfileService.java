package com.ssafy.githubble.domain.profile.service;

import com.ssafy.githubble.domain.profile.client.GithubProfileClient;
import com.ssafy.githubble.domain.profile.repository.ProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final GithubProfileClient githubProfileClient;
    private final ProfileRepository profileRepository;
}
