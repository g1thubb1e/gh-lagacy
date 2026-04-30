package com.ssafy.githubble.domain.profile.controller;

import com.ssafy.githubble.domain.profile.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/profiles")
@RequiredArgsConstructor
public class ProfileController {

    private final ProfileService profileService;
}

/**
 * 회원가입 후 랜딩 페이지 들어가면
 * 기술 스택 설정하는 Sth
 * 이후에 깃허브 내 랜딩 페이지 뜨기
 */