package com.ssafy.githubble.domain.sse.controller;

import com.ssafy.githubble.domain.sse.dto.request.SseJobCheckRequest;
import com.ssafy.githubble.domain.sse.dto.request.SseSubscriptionRequest;
import com.ssafy.githubble.domain.sse.dto.response.SseJobCheckResponse;
import com.ssafy.githubble.domain.sse.service.SseService;
import com.ssafy.githubble.global.dto.ApiResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequiredArgsConstructor
@RequestMapping("/v1/sse")
public class SseController {
    private final SseService sseService;

    @PostMapping("/status")
    public ResponseEntity<ApiResult<SseJobCheckResponse>> getJobStatus(@RequestBody SseJobCheckRequest request){
        String jobId = request.jobId();
        return ApiResult.success(sseService.findJob(jobId));
    }

    @PostMapping
    public SseEmitter subscribe(@RequestBody SseSubscriptionRequest request){
        SseEmitter emitter = new SseEmitter(5 * 60 * 1000L);
        String jobId = request.jobId();
        sseService.register(jobId, emitter);

        emitter.onCompletion(() -> {
            sseService.remove(jobId, emitter);
        });

        emitter.onTimeout(() -> {
            sseService.remove(jobId, emitter);
            emitter.complete();
        });

        emitter.onError(e -> {
            sseService.remove(jobId, emitter);
        });

        return emitter;
    }

}
