package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.component.QueryIntent;
import com.ssafy.githubble.domain.ai.dto.request.QueryRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.service.QueryService;
import com.ssafy.githubble.global.code.SuccessCode;
import com.ssafy.githubble.global.dto.ApiResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/v1")
@RequiredArgsConstructor
@Tag(name = "AI Query", description = "AI 질의응답 및 검색 컨텍스트 확인 API")
@SecurityRequirement(name = "cookieAuth")
public class QueryController {

    private final QueryService queryService;

    @PostMapping("/agent/qa-answer")
    public QaResponse queryQaAnswer(@Valid @RequestBody QueryRequest request) {
        QueryIntent route = queryService.route(request.getQuestion());
        QueryResponse answerA = queryService.answer(request.getQuestion(), request.getArchId(), false);
        QueryResponse answerB = queryService.answerVector(request.getQuestion(), request.getArchId());

        CompletableFuture.runAsync(() ->
                queryService.evalAndSave(request.getQuestion(), request.getArchId()));

        return new QaResponse(answerA, answerB, route);
        //return new QaResponse(null, null, route);
    }

    @PostMapping("/agent/chat/http")
    public QueryResponse legacyQueryHttp(@Valid @RequestBody QueryRequest request) {
        return queryService.answer(request.getQuestion(), request.getArchId(), false);
    }

    @PostMapping(value = "/agent/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> legacyQuery(@Valid @RequestBody QueryRequest request) {
        return queryService.answerFlux(request.getQuestion(), request.getArchId());
    }

    @PostMapping(value = "/agent/retrieve")
    public QueryResponse legacyQueryRetrieve(@Valid @RequestBody QueryRequest request) {
        return queryService.retrieve(request.getQuestion(), request.getArchId());
    }

    @PostMapping("/agent/chat/test")
    public QueryResponse legacyQueryTest(@Valid @RequestBody QueryRequest request) {
        String question = "이 프로젝트의 github 관련된 부분 설명해주세요";
        String archId = "ahmedkhaleel2004__gitdiagram";
        return queryService.answer(question, archId, true);
    }

    @PostMapping("/agent/route")
    public QueryIntent routeTest(@Valid @RequestBody QueryRequest request) {
        return queryService.route(request.getQuestion());
    }

    @Operation(summary = "새 AI 채팅 HTTP 질의", description = "새 채팅방을 생성하고 질문에 대한 AI 답변을 HTTP 응답으로 반환합니다. 요청 필드: question 필수, archId 선택, snapshotId 선택(nullable, repository_snapshot FK). conversationId는 body로 받지 않고 새 채팅이므로 서버에서 null 처리합니다.")
    @PostMapping("/query/http")
    public ResponseEntity<ApiResult<QueryResponse>> queryHttp(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        request.setConversationId(null);
        QueryResponse response = queryService.answerWithConversation(appuserId, request, false);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(summary = "기존 AI 채팅방 HTTP 질의", description = "path의 conversationId 필수. 해당 채팅방에서 이어서 질문하고 HTTP 응답으로 반환합니다. 요청 필드: question 필수, archId 선택, snapshotId 선택(nullable, repository_snapshot FK).")
    @PostMapping("/agent/conversations/{conversationId}/query/http")
    public ResponseEntity<ApiResult<QueryResponse>> queryHttpInConversation(
            HttpServletRequest httpServletRequest,
            @PathVariable Long conversationId,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        request.setConversationId(conversationId);
        QueryResponse response = queryService.answerWithConversation(appuserId, request, false);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(summary = "새 AI 채팅 SSE 질의", description = "새 채팅방을 생성하고 질문에 대한 AI 답변을 SSE로 스트리밍합니다. 요청 필드: question 필수, archId 선택, snapshotId 선택(nullable, repository_snapshot FK). conversationId는 body로 받지 않고 새 채팅이므로 서버에서 null 처리합니다.")
    @PostMapping(value = "/query", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> query(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        request.setConversationId(null);
        return queryService.answerFluxWithConversation(appuserId, request);
    }

    @Operation(summary = "기존 AI 채팅방 SSE 질의", description = "path의 conversationId 필수. 해당 채팅방에서 이어서 질문하고 SSE로 스트리밍합니다. 요청 필드: question 필수, archId 선택, snapshotId 선택(nullable, repository_snapshot FK).")
    @PostMapping(value = "/agent/conversations/{conversationId}/query", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> queryInConversation(
            HttpServletRequest httpServletRequest,
            @PathVariable Long conversationId,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        request.setConversationId(conversationId);
        return queryService.answerFluxWithConversation(appuserId, request);
    }

    @Operation(summary = "AI 검색 컨텍스트 조회", description = "질문과 아키텍처 ID를 기준으로 답변 생성 전 검색 컨텍스트를 조회합니다. 요청 필드: question 필수, archId 선택. snapshotId와 conversationId는 이 API에서 사용하지 않습니다.")
    @PostMapping(value = "/query/retrieve")
    public ResponseEntity<ApiResult<QueryResponse>> queryRetrieve(@Valid @RequestBody QueryRequest request) {
        QueryResponse response = queryService.retrieve(request.getQuestion(), request.getArchId());
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(summary = "AI 질의응답 테스트", description = "고정된 테스트 질문과 아키텍처 ID로 AI 질의응답 저장 흐름을 검증합니다. 요청 body는 형식 검증용이며 question은 필수지만 서버에서 테스트 값으로 덮어씁니다. conversationId는 서버에서 null 처리해 새 채팅으로 실행합니다.")
    @PostMapping("/query/test")
    public ResponseEntity<ApiResult<QueryResponse>> queryTest(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        request.setConversationId(null);
        request.setQuestion("이 프로젝트의 github 관련된 부분 설명해주세요");
        request.setArchId("ahmedkhaleel2004__gitdiagram");
        QueryResponse response = queryService.answerWithConversation(appuserId, request, true);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    private Long getAppuserId(HttpServletRequest httpServletRequest) {
        return (Long) httpServletRequest.getAttribute("appuserId");
    }

    record QaResponse(QueryResponse answerA, QueryResponse answerB, QueryIntent route) {}
}
