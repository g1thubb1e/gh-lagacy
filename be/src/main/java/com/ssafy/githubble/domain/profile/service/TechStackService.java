package com.ssafy.githubble.domain.profile.service;

import com.ssafy.githubble.domain.profile.domain.TechStack;
import com.ssafy.githubble.domain.profile.dto.TechStackResponse;
import com.ssafy.githubble.domain.profile.repository.TechStackRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TechStackService {
    private final TechStackRepository techStackRepository;
    private final S3PresignedUrlService s3PresignedUrlService;

    public List<TechStackResponse> getAllTechStacks() {
        return techStackRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    private TechStackResponse toResponse(TechStack techStack) {
        String iconUrl = s3PresignedUrlService.createGetUrl(techStack.getIcon());
        return TechStackResponse.from(techStack, iconUrl);
    }
}
