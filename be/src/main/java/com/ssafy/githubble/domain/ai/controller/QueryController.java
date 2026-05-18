package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import com.ssafy.githubble.domain.ai.dto.request.QueryRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.service.QueryService;
import com.ssafy.githubble.domain.ai.service.RoutingService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/v1/agent")
@RequiredArgsConstructor
public class QueryController {

    private final QueryService queryService;
    private final RoutingService routingService;

    @PostMapping("/qa-answer")
    public QaResponse queryQaAnswer(@Valid @RequestBody QueryRequest request) {
        QueryIntent route = routingService.classify(request.question());
        QueryResponse answerA = queryService.answer(request.question(), request.archId(), false);
        QueryResponse answerB = queryService.answerVector(request.question(), request.archId());

        String answerAText = answerA.getAnswer();
        String answerBText = answerB.getAnswer();
//        CompletableFuture.runAsync(() ->
//                queryService.evalAndSave(request.question(), request.archId(), answerAText, answerBText));
        CompletableFuture.runAsync(() ->
                queryService.evalAndSaveRAG(request.question(), request.archId()));

        return new QaResponse(answerA, answerB, route);
    }

    @PostMapping("/chat/http")
    public QueryResponse queryHttp(@Valid @RequestBody QueryRequest request) {
        return queryService.answer(request.question(), request.archId(), false);
    }
    
    // readme 정보를 확인해서 프로젝트 요약을 생성하는 로직 추후에 추가
    // readme 추가시 source 호출에 대한 부분도 같이 추가 필요
    @PostMapping(value = "/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> query(HttpServletRequest httpServletRequest,
                                               @Valid @RequestBody QueryRequest request) {
        Long appuserId = (Long) httpServletRequest.getAttribute("appuserId");
        return queryService.answerFlux(request.question(), request.archId(), false, appuserId);
    }

    @PostMapping(value = "/retrieve")
    public QueryResponse queryRetrieve(@Valid @RequestBody QueryRequest request) {
        return queryService.retrieve(request.question(), request.archId());
    }

    @PostMapping("/chat/test")
    public Flux<ServerSentEvent<String>> queryTest(@Valid @RequestBody QueryRequest request) {
        String question = "이 프로젝트의 github 관련된 부분 설명해주세요";
        String archId = "ahmedkhaleel2004__gitdiagram";
        return queryService.answerFlux(question, archId, true, null);
    }

    @PostMapping("/route")
    public QueryIntent routeTest(@Valid @RequestBody QueryRequest request) {
        routingService.classify(request.question());
        return routingService.classify(request.question());
    }

    record QaResponse(QueryResponse answerA, QueryResponse answerB, QueryIntent route) {}
}
