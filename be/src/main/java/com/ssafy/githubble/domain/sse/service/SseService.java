package com.ssafy.githubble.domain.sse.service;

import com.ssafy.githubble.domain.sse.dto.response.SseJobCheckResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
@RequiredArgsConstructor
public class SseService {
    private final ExecutorService executor = Executors.newFixedThreadPool(10);
    private final Map<String, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseJobCheckResponse findJob(String jobId){
        if(emitters.containsKey(jobId)) return new SseJobCheckResponse(true);
        return new SseJobCheckResponse(false);
    }

    // 새로운 작업을 생성, job 기준은 repo 정보
    public void register(String jobId, SseEmitter sseEmitter) {
        emitters.computeIfAbsent(jobId, key -> new CopyOnWriteArrayList<>())
                .add(sseEmitter);
    }

    public void remove(String jobId, SseEmitter emitter) {
        List<SseEmitter> list = emitters.get(jobId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(jobId);
            }
        }
    }

    public void send(String jobId, String eventName, String message) {
        sendData(jobId, eventName, Map.of(
                "jobId", jobId,
                "message", message
        ));
    }

    public void sendData(String jobId, String eventName, Object data) {
        List<SseEmitter> list = emitters.get(jobId);
        if (list == null) return;

        for (SseEmitter emitter : list) {
            try {
                emitter.send(SseEmitter.event()
                        .name(eventName)
                        .data(data));
            } catch (IOException e) {
                remove(jobId, emitter);
            }
        }
    }

    public void complete(String jobId) {
        List<SseEmitter> list = emitters.remove(jobId);
        if (list == null) return;

        for (SseEmitter emitter : list) {
            emitter.complete();
        }
    }
}
