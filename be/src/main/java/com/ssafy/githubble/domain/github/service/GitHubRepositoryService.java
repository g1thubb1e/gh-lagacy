package com.ssafy.githubble.domain.github.service;


import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.githubble.domain.github.dto.response.GitDiagramResponse;
import com.ssafy.githubble.global.code.ErrorCode;
import com.ssafy.githubble.global.exception.BusinessException;
import com.ssafy.githubble.global.properties.S3Properties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;

import java.nio.charset.StandardCharsets;

@Service
@RequiredArgsConstructor
public class GitHubRepositoryService {

    private final S3Client s3Client;
    private final S3Properties s3Properties;
    private final ObjectMapper objectMapper;

    public GitDiagramResponse getDiagram(String owner, String repo) {
        String key = s3Properties.getArtifactPrefix() + "/" + owner + "/" + repo + ".json";

        try {
            ResponseBytes<GetObjectResponse> objectBytes = s3Client.getObjectAsBytes(GetObjectRequest.builder()
                    .bucket(s3Properties.getBucket())
                    .key(key)
                    .build());

            String content = objectBytes.asString(StandardCharsets.UTF_8);
            return objectMapper.readValue(content, GitDiagramResponse.class);
        } catch (NoSuchKeyException e) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "다이어그램 파일이 없습니다.");
        } catch (JsonProcessingException e) {
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "다어이그램 파일 형식이 올바르지 않습니다.");
        } catch (SdkException e) {
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "S3에 문제가 발생하였습니다.");
        }
    }
}
