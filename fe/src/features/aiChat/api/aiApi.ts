import { apiFetch } from "../../../api/apiClient";
import type { AiChatRequest, AiChatResponse } from "../types/aiTypes";

// TODO: 백엔드 엔드포인트 확정 시 아래 _realChat 으로 교체
// const _realChat = (req: AiChatRequest) =>
//   apiFetch<AiChatResponse>("/v1/ai/chat", {
//     method: "POST",
//     body: JSON.stringify(req),
//   });

void apiFetch; // 실제 연동 전까지 import 유지용 (교체 시 삭제)

export const aiApi = {
  /** AI 채팅 요청. 현재는 mock 응답 반환. */
  chat: async (_req: AiChatRequest): Promise<AiChatResponse> => {
    await new Promise<void>((r) => setTimeout(r, 1200 + Math.random() * 800));
    return {
      parts: [{ type: "text", value: "현재 백엔드 연동 준비 중이에요. 곧 돌아올게요!" }],
    };
  },
};

/*
 * 사용 예시 (백엔드 연동 완료 후):
 *
 *   const { sendMessage } = useAiChat("acme-org/atlas-platform");
 *   sendMessage("로그인 방식은?");
 *   // → aiApi.chat({ repoId: "acme-org/atlas-platform", query: "로그인 방식은?" })
 *   // → POST /v1/ai/chat  →  AiChatResponse { parts: [...] }
 */
