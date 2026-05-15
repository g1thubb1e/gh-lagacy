package com.ssafy.githubble.domain.profile.service;

import com.ssafy.githubble.domain.profile.domain.GithubProfile;
import com.ssafy.githubble.domain.profile.domain.TechStack;
import com.ssafy.githubble.domain.profile.dto.TechStackResponse;
import com.ssafy.githubble.domain.profile.dto.UpdateMyTechStacksRequest;
import com.ssafy.githubble.domain.profile.repository.ProfileRepository;
import com.ssafy.githubble.domain.profile.repository.TechStackRepository;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TechStackService {
    private final TechStackRepository techStackRepository;
    private final S3PresignedUrlService s3PresignedUrlService;
    private final ProfileRepository profileRepository;

    // 모든 기술 스택 조회
    public List<TechStackResponse> getAllTechStacks() {
        return techStackRepository.findAllByOrderByNameAsc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // 기술 스택 업데이트
    @Transactional
    public void updateMyTechStacks(Long appuserId, UpdateMyTechStacksRequest request) {
        GithubProfile profile = profileRepository
                .findByAppuserId(appuserId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "프로필을 찾을 수 없습니다."));

        Set<UUID> requestedUuids = request.techStackUuids().stream()
                .collect(Collectors.toSet());

        List<TechStack> techStacks = techStackRepository.findAllByTechstackUuidIn(requestedUuids);

        if (techStacks.size() != requestedUuids.size()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "존재하지 않는 기술스택이 포함되어 있습니다.");
        }

        techStackMappingRepository.deleteByProfileId(profile.getGitprofileId());

        List<TechStackMapping> mappings = techStacks.stream()
                .map(ts -> TechStackMapping.builder()
                        .profileId(profile.getGitprofileId())
                        .techStackId(ts.getTechstackId())
                        .build())
                .toList();

        techStackMappingRepository.saveAll(mappings);
    }

    private TechStackResponse toResponse(TechStack techStack) {
        String iconUrl = s3PresignedUrlService.createGetUrl(techStack.getIcon());
        return TechStackResponse.from(techStack, iconUrl);
    }
}
