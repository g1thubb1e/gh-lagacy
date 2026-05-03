package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import com.ssafy.githubble.domain.ai.dto.request.QueryRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.service.QueryService;
import com.ssafy.githubble.domain.ai.service.RoutingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/v1")
@RequiredArgsConstructor
public class QueryController {

    private final QueryService queryService;
    private final RoutingService routingService;

    @PostMapping("/query/qa")
    public QueryResponse queryQa(@Valid @RequestBody QueryRequest request) {
        return queryService.answer(request.getQuestion(), request.getArchId(), false);
    }

    @PostMapping("/query/qa-answer")
    public QaResponse queryQaAnswer(@Valid @RequestBody QueryRequest request) {
        QueryIntent route = routingService.classify(request.getQuestion());
        QueryResponse answerA = queryService.answer(request.getQuestion(), request.getArchId(), false);
        QueryResponse answerB = queryService.answerQa(request.getQuestion(), request.getArchId(), "Vector");

        return new QaResponse(answerA, answerB, route);
    }

    @PostMapping("/query/http")
    public QueryResponse queryHttp(@Valid @RequestBody QueryRequest request) {
        return queryService.answer(request.getQuestion(), request.getArchId(), false);
    }

    @PostMapping(value = "/query", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> query(@Valid @RequestBody QueryRequest request) {
        return queryService.answerFlux(request.getQuestion(), request.getArchId());
    }

    @PostMapping(value = "/query/retrieve")
    public QueryResponse queryRetrieve(@Valid @RequestBody QueryRequest request) {
        return queryService.retrieve(request.getQuestion(), request.getArchId());
    }

    @PostMapping("/query/test")
    public QueryResponse queryTest(@Valid @RequestBody QueryRequest request) {
        request.setQuestion("이 프로젝트의 github 관련된 부분 설명해주세요");
        request.setArchId("ahmedkhaleel2004__gitdiagram");
        return queryService.answer(request.getQuestion(), request.getArchId(), true);
    }

    @PostMapping("/route")
    public QueryIntent routeTest(@Valid @RequestBody QueryRequest request) {
        routingService.classify(request.getQuestion());
        return routingService.classify(request.getQuestion());
    }

    record QaResponse(QueryResponse answerA, QueryResponse answerB, QueryIntent route) {}
}
