import { useEffect, useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Message, MessagePart } from '../types/aiTypes';
import { CodePathChip } from './CodePathChip';

// ─────────────────────────────────────────────────────────────
// RobotFace — AI 버블 좌측에 붙는 작은 이모티콘 얼굴
//   idle      [◕‿◕]
//   blink     [-‿-]
//   speaking  [◕o◕] ↔ [◕‿◕]
//   thinking  [◉_◉]
type FaceState = 'idle' | 'blink' | 'speaking' | 'thinking';

function RobotFace({ state = 'idle' }: { state?: FaceState }) {
  const [blink, setBlink] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(false);

  // idle 상태에서 가끔 깜빡임
  useEffect(() => {
    if (state !== 'idle') return;
    let alive = true;
    const tick = () => {
      if (!alive) return;
      setBlink(true);
      setTimeout(() => alive && setBlink(false), 140);
      setTimeout(tick, 2400 + Math.random() * 2200);
    };
    const t = setTimeout(tick, 1500 + Math.random() * 1500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [state]);

  // speaking 상태에서 입 열고 닫기
  useEffect(() => {
    if (state !== 'speaking') return;
    const id = setInterval(() => setMouthOpen((v) => !v), 180);
    return () => clearInterval(id);
  }, [state]);

  let face: string;
  if (state === 'thinking') face = '[◉_◉]';
  else if (state === 'speaking') face = mouthOpen ? '[◕o◕]' : '[◕‿◕]';
  else face = blink ? '[-‿-]' : '[◕‿◕]';

  return (
    <div
      aria-hidden="true"
      className="font-mono text-[16.5px] leading-none text-term-ai select-none whitespace-nowrap shrink-0 self-end mr-1.5 mb-1 tracking-[0.02em]"
    >
      {face}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
function MarkdownText({ text }: { text: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
        h1: ({ children }) => <h1 className="text-[17px] font-semibold text-term-ai mt-3 mb-2 first:mt-0">{children}</h1>,
        h2: ({ children }) => <h2 className="text-[16px] font-semibold text-term-ai mt-3 mb-2 first:mt-0">{children}</h2>,
        h3: ({ children }) => <h3 className="text-[15px] font-semibold text-term-ai mt-2 mb-1.5 first:mt-0">{children}</h3>,
        ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-0.5">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-0.5">{children}</ol>,
        li: ({ children }) => <li className="leading-[1.6]">{children}</li>,
        code: ({ className, children, ...props }) => {
          const isInline = !className;
          if (isInline) {
            return (
              <code className="px-1 py-0.5 bg-term-line/60 text-term-code rounded text-[13.5px]" {...props}>
                {children}
              </code>
            );
          }
          return (
            <code className="block whitespace-pre-wrap" {...props}>
              {children}
            </code>
          );
        },
        pre: ({ children }) => (
          <pre className="my-2 p-2.5 bg-term-line/40 border border-term-line overflow-x-auto text-[13.5px] leading-[1.5]">
            {children}
          </pre>
        ),
        table: ({ children }) => (
          <div className="overflow-x-auto">
            <table className="border-collapse text-[13.5px] w-full">{children}</table>
          </div>
        ),
        thead: ({ children }) => <thead className="border-b border-term-line">{children}</thead>,
        th: ({ children }) => <th className="px-2 py-1 text-left font-semibold text-term-ai">{children}</th>,
        td: ({ children }) => <td className="px-2 py-1 border-b border-term-line/40">{children}</td>,
        strong: ({ children }) => <strong className="text-term-code font-semibold">{children}</strong>,
        em: ({ children }) => <em className="italic">{children}</em>,
        a: ({ children, href }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-term-ai underline"
          >
            {children}
          </a>
        ),
        blockquote: ({ children }) => (
          <blockquote className="border-l-2 border-term-line pl-3 my-2 text-term-ink-dim italic">
            {children}
          </blockquote>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

interface TypingProps {
  charLimit: number;
  isActive: boolean;
}

interface Props {
  msg: Message;
  onZoom?: (nodeId: string) => void;
  typing?: TypingProps;
  streaming?: boolean;
}

function renderParts(
  parts: MessagePart[],
  limit: number | undefined,
  onZoom: Props['onZoom'],
  showCursor: boolean,
  isUser: boolean,
): ReactNode[] {
  let used = 0;
  const out: ReactNode[] = [];
  const isLimited = typeof limit === 'number';

  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (isLimited && used >= limit) break;

    if (p.type === 'code') {
      out.push(<CodePathChip key={i} path={p.value} onZoom={() => onZoom?.(p.node ?? '')} />);
      used += 1;
    } else if (p.type === 'br') {
      out.push(<br key={i} />);
      used += 1;
    } else {
      const v = p.value;
      const remaining = isLimited ? Math.max(0, limit - used) : v.length;
      const shown = remaining >= v.length ? v : v.slice(0, remaining);
      
      if (p.type === 'em' || p.type === 'dim') {
        const className =
          p.type === 'em' ? 'text-term-code font-semibold' : 'text-term-ink-dim italic';
        out.push(
          <span key={i} className={className}>
            {shown}
          </span>,
        );
      } else {
        if (!isUser) {
          out.push(<MarkdownText key={i} text={shown} />);
        } else {
          out.push(<span key={i}>{shown}</span>);
        }
      }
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

export function MessageBubble({ msg, onZoom, typing, streaming }: Props) {
  const isUser = msg.role === 'user';
  const showCursor = typing?.isActive ?? streaming ?? false;

  // 현재 메시지에 실제 텍스트 내용이 있는지 (br/code 제외, text의 value 길이 합산)
  const hasContent = msg.parts.some(
    (p) => p.type !== 'br' && 'value' in p && p.value.length > 0
  );

  // streaming 중인데 아직 내용 없으면 thinking, 있으면 speaking
  const faceState: FaceState = streaming
    ? hasContent
      ? 'speaking'
      : 'thinking'
    : typing?.isActive
      ? 'speaking'
      : 'idle';

  return (
    <div className={`flex items-end mb-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* AI 버블 좌측에 얼굴 — 버블보다 먼저 렌더해서 좌측에 배치 */}
      {!isUser && <RobotFace state={faceState} />}

      {/* 버블 */}
      <div className="relative bg-term-inset border border-term-line max-w-[92%] w-full px-3 py-2.5">
        {/* accent bar */}
        <div className={`absolute top-2 bottom-2 w-0.5 ${isUser ? 'right-0 bg-term-user' : 'left-0 bg-term-ai'}`} />

        {/* 헤더: ▸ ROLE · time */}
        <div
          className={`flex items-center gap-1.5 mb-1.5 font-mono text-[10px] tracking-[.10em] uppercase select-none ${
            isUser ? 'flex-row-reverse' : 'flex-row'
          }`}
        >
          <span className={isUser ? 'text-term-user' : 'text-term-ai'}>▸</span>
          <span className={isUser ? 'text-term-user' : 'text-term-ai'}>{isUser ? 'YOU' : 'DEV-UNIT'}</span>
          <span className="text-term-ink-dimmer">·</span>
          <span className="text-term-ink-dimmer tracking-[.06em]">{msg.time}</span>
        </div>

        {/* 본문 */}
        <div
          className={`font-mono text-[14.5px] leading-[1.7] text-term-ink break-words [overflow-wrap:anywhere] ${
            isUser ? 'text-right' : 'text-left'
          }`}
        >
          {renderParts(msg.parts, typing?.charLimit, onZoom, showCursor, isUser)}
        </div>
      </div>
    </div>
  );
}
