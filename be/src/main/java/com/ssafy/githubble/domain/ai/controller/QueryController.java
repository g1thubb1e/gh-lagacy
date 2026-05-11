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

import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/v1")
@RequiredArgsConstructor
@Tag(name = "AI Query", description = "AI 질의응답 및 검색 컨텍스트 확인 API")
@SecurityRequirement(name = "cookieAuth")
public class QueryController {

    private final QueryService queryService;

    @Operation(
            summary = "AI 답변 A/B 비교 생성",
            description = "질문과 archId를 기준으로 Graph RAG 답변과 Vector RAG 답변을 함께 생성하고 라우팅 결과를 반환합니다. QA 평가용 공개 API이며 대화방에는 저장하지 않습니다."
    )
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

    @Operation(
            summary = "레거시 AI 채팅 HTTP 질의",
            description = "대화방 저장 없이 질문과 archId만으로 AI 답변을 HTTP 응답으로 반환합니다. 기존 공개 채팅 API 호환을 위해 유지합니다."
    )
    @PostMapping("/agent/chat/http")
    public QueryResponse legacyQueryHttp(@Valid @RequestBody QueryRequest request) {
        return queryService.answer(request.getQuestion(), request.getArchId(), false);
    }

    @Operation(
            summary = "레거시 AI 채팅 SSE 질의",
            description = "대화방 저장 없이 질문과 archId만으로 AI 답변을 SSE 스트림으로 반환합니다. 기존 공개 채팅 API 호환을 위해 유지합니다."
    )
    @PostMapping(value = "/agent/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> legacyQuery(@Valid @RequestBody QueryRequest request) {
        return queryService.answerFlux(request.getQuestion(), request.getArchId());
    }

    @Operation(
            summary = "레거시 AI 검색 컨텍스트 조회",
            description = "질문과 archId를 기준으로 답변 생성 전 검색 컨텍스트를 조회합니다. 대화방 저장 없이 raw context 확인 용도로 사용합니다."
    )
    @PostMapping(value = "/agent/retrieve")
    public QueryResponse legacyQueryRetrieve(@Valid @RequestBody QueryRequest request) {
        return queryService.retrieve(request.getQuestion(), request.getArchId());
    }

    @Operation(
            summary = "레거시 AI 채팅 테스트",
            description = "고정 질문과 고정 archId로 테스트 답변을 반환합니다. 요청 body는 형식 검증용이며 실제 질문과 archId는 서버의 테스트 값으로 덮어씁니다."
    )
    @PostMapping("/agent/chat/test")
    public QueryResponse legacyQueryTest(@Valid @RequestBody QueryRequest request) {
        String question = "이 프로젝트의 github 관련된 부분 설명해주세요";
        String archId = "ahmedkhaleel2004__gitdiagram";
        return queryService.answer(question, archId, true);
    }

    @Operation(
            summary = "AI 질문 라우팅 확인",
            description = "질문을 분석해 AI 질의 의도를 분류한 QueryIntent를 반환합니다. 답변 생성이나 대화방 저장은 수행하지 않습니다."
    )
    @PostMapping("/agent/route")
    public QueryIntent routeTest(@Valid @RequestBody QueryRequest request) {
        return queryService.route(request.getQuestion());
    }

    @Operation(summary = "새 AI 채팅 HTTP 질의", description = "새 채팅방을 생성하고 질문에 대한 AI 답변을 HTTP 응답으로 반환합니다. 요청 필드: question 필수, archId 선택, repoId 선택. conversationUuid는 body로 받지 않고 새 채팅이므로 서버에서 null 처리합니다.")
    @PostMapping("/query/http")
    public ResponseEntity<ApiResult<QueryResponse>> queryHttp(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        QueryResponse response = queryService.answerWithConversation(appuserId, null, request, false);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(summary = "기존 AI 채팅방 HTTP 질의", description = "path의 conversationUuid 필수. 해당 채팅방에서 이어서 질문하고 HTTP 응답으로 반환합니다. 요청 필드: question 필수, archId 선택, repoId 선택.")
    @PostMapping("/agent/conversations/{conversationUuid}/query/http")
    public ResponseEntity<ApiResult<QueryResponse>> queryHttpInConversation(
            HttpServletRequest httpServletRequest,
            @PathVariable UUID conversationUuid,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        QueryResponse response = queryService.answerWithConversation(appuserId, conversationUuid, request, false);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(summary = "새 AI 채팅 SSE 질의", description = "새 채팅방을 생성하고 질문에 대한 AI 답변을 SSE로 스트리밍합니다. 요청 필드: question 필수, archId 선택, repoId 선택. conversationUuid는 body로 받지 않고 새 채팅이므로 서버에서 null 처리합니다.")
    @PostMapping(value = "/query", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> query(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        return queryService.answerFluxWithConversation(appuserId, null, request);
    }

    @Operation(summary = "기존 AI 채팅방 SSE 질의", description = "path의 conversationUuid 필수. 해당 채팅방에서 이어서 질문하고 SSE로 스트리밍합니다. 요청 필드: question 필수, archId 선택, repoId 선택.")
    @PostMapping(value = "/agent/conversations/{conversationUuid}/query", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> queryInConversation(
            HttpServletRequest httpServletRequest,
            @PathVariable UUID conversationUuid,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        return queryService.answerFluxWithConversation(appuserId, conversationUuid, request);
    }

    @Operation(summary = "AI 검색 컨텍스트 조회", description = "질문과 아키텍처 ID를 기준으로 답변 생성 전 검색 컨텍스트를 조회합니다. 요청 필드: question 필수, archId 선택. repoId와 conversationUuid는 이 API에서 사용하지 않습니다.")
    @PostMapping(value = "/query/retrieve")
    public ResponseEntity<ApiResult<QueryResponse>> queryRetrieve(@Valid @RequestBody QueryRequest request) {
        QueryResponse response = queryService.retrieve(request.getQuestion(), request.getArchId());
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    @Operation(summary = "AI 질의응답 테스트", description = "고정된 테스트 질문과 아키텍처 ID로 AI 질의응답 저장 흐름을 검증합니다. 요청 body는 형식 검증용이며 question은 필수지만 서버에서 테스트 값으로 덮어씁니다. conversationUuid는 서버에서 null 처리해 새 채팅으로 실행합니다.")
    @PostMapping("/query/test")
    public ResponseEntity<ApiResult<QueryResponse>> queryTest(
            HttpServletRequest httpServletRequest,
            @Valid @RequestBody QueryRequest request
    ) {
        Long appuserId = getAppuserId(httpServletRequest);
        request.setQuestion("이 프로젝트의 github 관련된 부분 설명해주세요");
        request.setArchId("ahmedkhaleel2004__gitdiagram");
        QueryResponse response = queryService.answerWithConversation(appuserId, null, request, true);
        return ApiResult.success(SuccessCode.SUCCESS, response);
    }

    private Long getAppuserId(HttpServletRequest httpServletRequest) {
        return (Long) httpServletRequest.getAttribute("appuserId");
    }

    record QaResponse(QueryResponse answerA, QueryResponse answerB, QueryIntent route) {}
}
