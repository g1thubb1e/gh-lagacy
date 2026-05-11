package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import com.ssafy.githubble.domain.ai.dto.request.QueryRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.service.QueryService;
import com.ssafy.githubble.domain.ai.service.RoutingService;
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

        CompletableFuture.runAsync(() ->
                queryService.evalAndSave(request.question(), request.archId()));

        return new QaResponse(answerA, answerB, route);
        //return new QaResponse(null, null, route);
    }

    @PostMapping("/chat/http")
    public QueryResponse queryHttp(@Valid @RequestBody QueryRequest request) {
        return queryService.answer(request.question(), request.archId(), false);
    }

    @PostMapping(value = "/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> query(@Valid @RequestBody QueryRequest request) {
        return queryService.answerFlux(request.question(), request.archId(), false);
    }

    @PostMapping(value = "/retrieve")
    public QueryResponse queryRetrieve(@Valid @RequestBody QueryRequest request) {
        return queryService.retrieve(request.question(), request.archId());
    }

    @PostMapping("/chat/test")
    public Flux<ServerSentEvent<String>> queryTest(@Valid @RequestBody QueryRequest request) {
        String question = "이 프로젝트의 github 관련된 부분 설명해주세요";
        String archId = "ahmedkhaleel2004__gitdiagram";
        return queryService.answerFlux(question, archId, true);
    }

    @PostMapping("/route")
    public QueryIntent routeTest(@Valid @RequestBody QueryRequest request) {
        routingService.classify(request.question());
        return routingService.classify(request.question());
    }

    record QaResponse(QueryResponse answerA, QueryResponse answerB, QueryIntent route) {}
}
