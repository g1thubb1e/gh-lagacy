package com.ssafy.githubble.domain.ai.dto.request;

import jakarta.validation.constraints.NotBlank;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QueryRequest {

    @NotBlank
    @Schema(description = "필수. AI에게 전달할 사용자 질문입니다.", example = "이 저장소의 인증 흐름은 어떤 파일에서 시작하나요?", requiredMode = Schema.RequiredMode.REQUIRED)
    private String question;

    @Schema(description = "선택. 질의 대상 아키텍처 ID입니다. 생략 시 서버가 사용 가능한 아키텍처를 자동 선택합니다.", example = "spring-projects__spring-petclinic", requiredMode = Schema.RequiredMode.NOT_REQUIRED)
    private String archId; // null/blank 허용 — 생략 시 resolveArchId() 자동 채택

    @Schema(hidden = true)
    private Long conversationId; // null이면 첫 질문 제목으로 채팅방 자동 생성

    // TODO: repository_snapshot 연동 구현 전까지 null 허용. 추후 snapshot_id 필수 전환 예정.
    @Schema(description = "선택(nullable). repository_snapshot FK입니다. 현재 repository_snapshot 연동 구현 전까지 null을 허용합니다.", example = "10", nullable = true, requiredMode = Schema.RequiredMode.NOT_REQUIRED)
    private Long snapshotId;
}
