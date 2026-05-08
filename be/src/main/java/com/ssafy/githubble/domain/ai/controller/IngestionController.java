package com.ssafy.githubble.domain.ai.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.ssafy.githubble.domain.ai.dto.request.IngestRequest;
import com.ssafy.githubble.domain.ai.service.IngestionService;
import com.ssafy.githubble.domain.sse.service.SseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/v1/ingest")
@RequiredArgsConstructor
public class IngestionController {

    private final IngestionService ingestionService;
    private final SseService sseService;
    private final ResourceLoader resourceLoader;
    private final ObjectMapper objectMapper;

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, Object> ingest(@Valid @RequestBody IngestRequest request) {
        Map<String, Object> result =  ingestionService.ingest(request);
        String jobId = request.username() + "/" + request.repo();
        sseService.send(jobId, "step-completed","RAG 생성 완료");
        sseService.send(jobId, "completed", "전체 작업이 완료되었습니다.");
        sseService.complete(jobId);
        return result;
    }

    @PostMapping("/test")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Map<String, Object> ingest() throws IOException {
        // 1. 프로젝트 루트의 test-data 폴더 내 파일을 Resource로 읽어옴
        // "file:" 접두사를 사용하면 프로젝트 루트 경로를 기준으로 탐색합니다.
        Resource resource = resourceLoader.getResource("file:docs/test-data/test_diagram.json");

        // 2. JSON 파일을 IngestRequest 객체로 역직렬화
        IngestRequest request = objectMapper.readValue(resource.getInputStream(), IngestRequest.class);

        // 3. 서비스 레이어 호출
        return ingestionService.ingest(request);
    }
}
