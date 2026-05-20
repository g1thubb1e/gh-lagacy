import { useEffect, useRef } from "react";
import type { Message } from "../types/aiTypes";
import { AiPanelFooter } from "./AiPanelFooter";
import { AiPanelHeader } from "./AiPanelHeader";
import { MessageStream } from "./MessageStream";
import { PromptInput } from "./PromptInput";
import { SuggestionChips } from "./SuggestionChips";

const SUGGESTIONS = ["어떤 서비스야?", "로그인 방식은?", "결제 흐름은?"];

const FOCUSABLE_SEL =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  messages: Message[];
  thinking: boolean;
  typingIdx: number;
  typingChars: number;
  streamingIdx: number;
  sendMessage: (question: string) => void;
  onMinimize: () => void;
  onClose: () => void;
  repoName?: string;
  visible: boolean;
}

export function AiPanel({
  messages,
  thinking,
  typingIdx,
  typingChars,
  streamingIdx,
  sendMessage,
  onMinimize,
  onClose,
  repoName,
  visible
}: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  // 포커스 트랩 + 열릴 때 입력창으로 포커스 이동 (visible에 의존)
  useEffect(() => {
    if (!visible) {
      // 최소화되거나 닫힐 때 이전 포커스 복원
      prevFocusRef.current?.focus?.();
      return;
    }

    prevFocusRef.current = document.activeElement as HTMLElement;

    const panel = panelRef.current;
    if (!panel) return;

    // input 으로 초기 포커스 (약간 지연해 렌더 완료 보장)
    const t = setTimeout(() => {
      const input = panel.querySelector<HTMLElement>("input");
      input?.focus();
    }, 60);

    const trapTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const nodes = panel.querySelectorAll<HTMLElement>(FOCUSABLE_SEL);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", trapTab);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", trapTab);
    };
  }, [visible]);

  return (
    <aside
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-label="DEV-UNIT AI 콘솔"
      className="
        fixed z-50 flex flex-col overflow-hidden rounded-xl
        bg-term-panel-translucent border border-term-line
        right-[3%] top-1/2 -translate-y-1/2
        w-[60vw] h-[80vh]
        max-[1024px]:w-[80vw] max-[720px]:right-0 max-[720px]:left-0
        max-[720px]:bottom-0 max-[720px]:top-auto
        max-[720px]:translate-y-0
        max-[720px]:w-full max-[720px]:h-[85vh]
        max-[720px]:border-x-0 max-[720px]:border-b-0 max-[720px]:rounded-none
      "
    >
      <AiPanelHeader onMinimize={onMinimize} onClose={onClose} thinking={thinking} />

      <MessageStream
        messages={messages}
        thinking={thinking}
        typingIdx={typingIdx}
        typingChars={typingChars}
        streamingIdx={streamingIdx}
        onZoom={(nodeId) => console.log("[AI] zoom to:", nodeId)}
      />

      <div className="px-3.5 pt-2.5 pb-3 border-t border-term-line">
        <div className="mb-2.5">
          <SuggestionChips items={SUGGESTIONS} onPick={sendMessage} />
        </div>
        <PromptInput onSend={sendMessage} disabled={thinking} />
      </div>

      <AiPanelFooter repoName={repoName} />
    </aside>
  );
}
