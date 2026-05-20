import { useEffect, useRef } from "react";
import type { Message } from "../types/aiTypes";
import type { AiPanelMode } from "../hooks/useAiPanel";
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
  mode: AiPanelMode;
  prevMode: AiPanelMode;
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
  mode,
  prevMode,
}: Props) {
  const panelRef = useRef<HTMLElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const isVisible = mode === "open";

  useEffect(() => {
    if (!isVisible) {
      prevFocusRef.current?.focus?.();
      return;
    }

    prevFocusRef.current = document.activeElement as HTMLElement;
    const panel = panelRef.current;
    if (!panel) return;

    const t = setTimeout(() => {
      panel.querySelector<HTMLElement>("input")?.focus();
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
  }, [isVisible]);

  // minimized 연관 전환은 우측 하단 origin, 나머지는 center
  const involvesMinimized =
    mode === "minimized" || (mode === "open" && prevMode === "minimized");
  const transformOrigin = involvesMinimized ? "bottom right" : "center";

  let transform = "scale(1)";
  let opacity = 1;
  if (mode === "minimized") {
    transform = "scale(0.3) translate(40%, 40%)";
    opacity = 0;
  } else if (mode === "closed") {
    transform = "scale(0.85)";
    opacity = 0;
  }

  return (
    <aside
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-hidden={!isVisible}
      aria-label="DEV-UNIT AI 콘솔"
      className="
        fixed z-[10000] flex flex-col overflow-hidden rounded-xl
        bg-term-panel-translucent border border-term-line
        right-[3%] top-1/2 -translate-y-1/2
        w-[53vw] h-[76vh]
        max-[1024px]:w-[75vw] max-[720px]:right-0 max-[720px]:left-0
        max-[720px]:bottom-0 max-[720px]:top-auto
        max-[720px]:translate-y-0
        max-[720px]:w-full max-[720px]:h-[85vh]
        max-[720px]:border-x-0 max-[720px]:border-b-0 max-[720px]:rounded-none
      "
      style={{
        transform,
        opacity,
        transformOrigin,
        transition: "transform 300ms ease-out, opacity 300ms ease-out",
        pointerEvents: isVisible ? "auto" : "none",
      }}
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
