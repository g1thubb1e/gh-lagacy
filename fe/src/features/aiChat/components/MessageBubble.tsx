import type { ReactNode } from "react";
import type { Message, MessagePart } from "../types/aiTypes";
import { CodePathChip } from "./CodePathChip";

interface TypingProps {
  charLimit: number;
  isActive: boolean;
}

interface Props {
  msg: Message;
  onZoom?: (nodeId: string) => void;
  typing?: TypingProps;
}

function renderParts(
  parts: MessagePart[],
  limit: number | undefined,
  onZoom: Props["onZoom"],
  showCursor: boolean,
): ReactNode[] {
  let used = 0;
  const out: ReactNode[] = [];
  const isLimited = typeof limit === "number";

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (isLimited && used >= limit) break;

    if (p.type === "code") {
      out.push(
        <CodePathChip key={i} path={p.value} onZoom={() => onZoom?.(p.node ?? "")} />,
      );
      used += 1;
    } else if (p.type === "br") {
      out.push(<br key={i} />);
      used += 1;
    } else {
      const v = p.value;
      const remaining = isLimited ? Math.max(0, limit - used) : v.length;
      const shown = remaining >= v.length ? v : v.slice(0, remaining);
      const className =
        p.type === "em"
          ? "text-term-code font-semibold"
          : p.type === "dim"
            ? "text-term-ink-dim italic"
            : undefined;
      out.push(<span key={i} className={className}>{shown}</span>);
      used += shown.length;
      if (isLimited && shown.length < v.length) break;
    }
  }

  if (showCursor) {
    out.push(
      <span
        key="cursor"
        className="inline-block w-1.5 h-[0.85em] bg-term-ink ml-0.5 translate-y-[2px] animate-term-blink"
      />,
    );
  }

  return out;
}

export function MessageBubble({ msg, onZoom, typing }: Props) {
  const isUser = msg.role === "user";
  const showCursor = typing?.isActive ?? false;

  return (
    <div className={`flex items-end mb-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      {/* 버블 */}
      <div className="relative bg-term-inset border border-term-line max-w-[82%] px-3 py-2.5">
        {/* accent bar — AI 좌측 / User 우측, 상하 8px 인셋 */}
        <div
          className={`absolute top-2 bottom-2 w-0.5 ${
            isUser ? "right-0 bg-term-user" : "left-0 bg-term-ai"
          }`}
        />

        {/* 헤더: ▸ ROLE · time */}
        <div
          className={`flex items-center gap-1.5 mb-1.5 font-mono text-[10px] tracking-[.10em] uppercase select-none ${
            isUser ? "flex-row-reverse" : "flex-row"
          }`}
        >
          <span className={isUser ? "text-term-user" : "text-term-ai"}>▸</span>
          <span className={isUser ? "text-term-user" : "text-term-ai"}>
            {isUser ? "YOU" : "DEV-UNIT"}
          </span>
          <span className="text-term-ink-dimmer">·</span>
          <span className="text-term-ink-dimmer tracking-[.06em]">{msg.time}</span>
        </div>

        {/* 본문 */}
        <div
          className={`font-mono text-[13px] leading-[1.7] text-term-ink break-words [overflow-wrap:anywhere] ${
            isUser ? "text-right" : "text-left"
          }`}
        >
          {renderParts(msg.parts, typing?.charLimit, onZoom, showCursor)}
        </div>
      </div>
    </div>
  );
}
