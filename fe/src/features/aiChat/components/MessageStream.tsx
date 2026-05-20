import { useLayoutEffect, useRef } from "react";
import type { Message } from "../types/aiTypes";
import { totalCharCount } from "../hooks/useTypingEffect";
import { MessageBubble } from "./MessageBubble";

function AnalyzingDots() {
  return (
    <div className="flex items-center gap-2 pb-3 font-mono text-[11px] text-term-ink-dim tracking-[.08em]">
      <span className="text-term-ai">DEV-UNIT</span>
      <span>분석 중</span>
      <span className="inline-block w-5">...</span>
    </div>
  );
}

interface Props {
  messages: Message[];
  thinking: boolean;
  typingIdx: number;
  typingChars: number;
  streamingIdx: number;
  onZoom?: (nodeId: string) => void;
}

export function MessageStream({ messages, thinking, typingIdx, typingChars, streamingIdx, onZoom }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  };

  // 모든 메시지의 텍스트 내용 길이 합산 (스트리밍 시 실시간 감지용)
  const totalLength = messages
    .map((m) => m.parts.map((p) => (p.type !== "br" && "value" in p ? p.value : "")).join(""))
    .join("").length;

  useLayoutEffect(scrollToBottom, [messages, thinking, totalLength]);

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto px-3.5 pt-3.5 pb-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-term-line"
    >
      {messages.map((msg, i) => {
        const isTypingThis = i === typingIdx;
        const total = totalCharCount(msg.parts);
        const isActive = isTypingThis && typingChars < total;
        const isStreamingThis = i === streamingIdx;
        return (
          <MessageBubble
            key={msg.id}
            msg={msg}
            onZoom={onZoom}
            typing={isTypingThis ? { charLimit: typingChars, isActive } : undefined}
            streaming={isStreamingThis}
          />
        );
      })}
      {thinking && <AnalyzingDots />}
    </div>
  );
}
