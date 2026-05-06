package com.ssafy.githubble.domain.ai.controller;

import com.ssafy.githubble.domain.ai.dto.request.QueryRequest;
import com.ssafy.githubble.domain.ai.dto.reseponse.QueryResponse;
import com.ssafy.githubble.domain.ai.service.QueryService;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.codec.ServerSentEvent;
import reactor.core.publisher.Flux;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class QueryControllerTest {

    private static final Long APPUSER_ID = 1L;
    private static final Long CONVERSATION_ID = 10L;

    private QueryService queryService;
    private QueryController controller;
    private HttpServletRequest httpServletRequest;

    @BeforeEach
    void setUp() {
        queryService = mock(QueryService.class);
        controller = new QueryController(queryService);
        httpServletRequest = mock(HttpServletRequest.class);
        when(httpServletRequest.getAttribute("appuserId")).thenReturn(APPUSER_ID);
    }

    @Test
    @DisplayName("새 채팅 HTTP 질의는 conversationId 없이 새 채팅방 생성을 요청한다")
    void newConversationHttpQueryClearsConversationId() {
        QueryRequest request = queryRequest(99L);
        QueryResponse response = QueryResponse.builder().conversationId(CONVERSATION_ID).build();
        when(queryService.answerWithConversation(eq(APPUSER_ID), any(QueryRequest.class), eq(false)))
                .thenReturn(response);

        controller.queryHttp(httpServletRequest, request);

        ArgumentCaptor<QueryRequest> captor = ArgumentCaptor.forClass(QueryRequest.class);
        verify(queryService).answerWithConversation(eq(APPUSER_ID), captor.capture(), eq(false));
        assertThat(captor.getValue().getConversationId()).isNull();
    }

    @Test
    @DisplayName("특정 채팅방 HTTP 질의는 path의 conversationId로 이어서 대화한다")
    void existingConversationHttpQueryUsesPathConversationId() {
        QueryRequest request = queryRequest(null);
        QueryResponse response = QueryResponse.builder().conversationId(CONVERSATION_ID).build();
        when(queryService.answerWithConversation(eq(APPUSER_ID), any(QueryRequest.class), eq(false)))
                .thenReturn(response);

        controller.queryHttpInConversation(httpServletRequest, CONVERSATION_ID, request);

        ArgumentCaptor<QueryRequest> captor = ArgumentCaptor.forClass(QueryRequest.class);
        verify(queryService).answerWithConversation(eq(APPUSER_ID), captor.capture(), eq(false));
        assertThat(captor.getValue().getConversationId()).isEqualTo(CONVERSATION_ID);
    }

    @Test
    @DisplayName("새 채팅 SSE 질의는 conversationId 없이 새 채팅방 생성을 요청한다")
    void newConversationStreamQueryClearsConversationId() {
        QueryRequest request = queryRequest(99L);
        when(queryService.answerFluxWithConversation(eq(APPUSER_ID), any(QueryRequest.class)))
                .thenReturn(Flux.empty());

        controller.query(httpServletRequest, request);

        ArgumentCaptor<QueryRequest> captor = ArgumentCaptor.forClass(QueryRequest.class);
        verify(queryService).answerFluxWithConversation(eq(APPUSER_ID), captor.capture());
        assertThat(captor.getValue().getConversationId()).isNull();
    }

    @Test
    @DisplayName("특정 채팅방 SSE 질의는 path의 conversationId로 이어서 대화한다")
    void existingConversationStreamQueryUsesPathConversationId() {
        QueryRequest request = queryRequest(null);
        when(queryService.answerFluxWithConversation(eq(APPUSER_ID), any(QueryRequest.class)))
                .thenReturn(Flux.<ServerSentEvent<String>>empty());

        controller.queryInConversation(httpServletRequest, CONVERSATION_ID, request);

        ArgumentCaptor<QueryRequest> captor = ArgumentCaptor.forClass(QueryRequest.class);
        verify(queryService).answerFluxWithConversation(eq(APPUSER_ID), captor.capture());
        assertThat(captor.getValue().getConversationId()).isEqualTo(CONVERSATION_ID);
    }

    private QueryRequest queryRequest(Long conversationId) {
        QueryRequest request = new QueryRequest();
        request.setQuestion("이 프로젝트 구조 설명해줘");
        request.setArchId("spring-projects__spring-petclinic");
        request.setConversationId(conversationId);
        request.setSnapshotId(10L);
        return request;
    }
}
