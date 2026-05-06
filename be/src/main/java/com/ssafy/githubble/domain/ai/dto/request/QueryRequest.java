package com.ssafy.githubble.domain.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QueryRequest {

    @NotBlank
    private String question;

    private String archId; // null/blank 허용 — 생략 시 resolveArchId() 자동 채택

    private Long conversationId; // null이면 첫 질문 제목으로 채팅방 자동 생성

    // TODO: repository_snapshot 연동 구현 전까지 null 허용. 추후 snapshot_id 필수 전환 예정.
    private Long snapshotId;
}
