import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { Message } from "../types/aiTypes";
import { aiApi } from "../api/aiApi";
import { totalCharCount, useTypingEffect } from "./useTypingEffect";

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * AI 채팅 상태 관리. 메시지는 컴포넌트 로컬 useState로 유지.
 *
 * 사용 예시:
 *   const { messages, thinking, sendMessage } = useAiChat("acme-org/atlas");
 *   sendMessage("로그인 방식은?");  // optimistic update → AI 응답 append
 */
export function useAiChat(repoId = "", initialMessages: Message[] = []) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const { typingIdx, typingChars, startTyping, reset: resetTyping } = useTypingEffect();

  const mutation = useMutation({
    mutationFn: (text: string) => aiApi.chat({ repoId, query: text }),

    // optimistic: 사용자 메시지 즉시 추가
    onMutate: (text) => {
      const userMsg: Message = {
        id: makeId(),
        role: "user",
        time: nowHHMM(),
        parts: [{ type: "text", value: text }],
      };
      setMessages((prev) => [...prev, userMsg]);
      return { userMsgId: userMsg.id };
    },

    // 성공: AI 응답 append + 타이핑 효과 시작
    onSuccess: (data) => {
      const aiMsg: Message = {
        id: makeId(),
        role: "ai",
        time: nowHHMM(),
        parts: data.parts,
      };
      setMessages((prev) => {
        const next = [...prev, aiMsg];
        const total = totalCharCount(data.parts);
        setTimeout(() => startTyping(next.length - 1, total, 22), 30);
        return next;
      });
    },

    // 실패: 에러 메시지 append (사용자 메시지는 유지)
    onError: () => {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "ai" as const,
          time: nowHHMM(),
          parts: [{ type: "dim" as const, value: "// 연결 오류. 잠시 후 다시 시도해 주세요." }],
        },
      ]);
    },
  });

  const sendMessage = (text: string) => {
    if (mutation.isPending) return;
    mutation.mutate(text);
  };

  const resetChat = (initialMsgs: Message[] = []) => {
    resetTyping();
    mutation.reset();
    setMessages(initialMsgs);
  };

  return {
    messages,
    thinking: mutation.isPending,
    typingIdx,
    typingChars,
    sendMessage,
    resetChat,
  };
}
