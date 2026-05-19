import './ProfileReadme.css';
import { useState, useRef, useEffect, useCallback } from 'react';
import type { Stack } from '../techstack/types/techStackTypes';
import type { MyProfile } from '../../types/profile';
import { useInputLockStore } from '../../stores/inputLockStore';
import { useTechCommand } from '../techstack/hooks/useTechCommand';

interface ProfileReadmeProps {
  user: MyProfile;
  techStack: Stack[];
  isFirstOpen: boolean;
}

type InlineMessage =
  | { type: 'success'; text: string }
  | { type: 'error'; text: string }
  | { type: 'help'; lines: string[] };

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function ProfileReadme({ user, techStack, isFirstOpen }: ProfileReadmeProps) {
  const lineClass = (n: number) => (isFirstOpen ? `term-line-${n}` : '');
  const containerClass = isFirstOpen ? 'terminal-slide-in' : 'terminal-crt-flash';

  const [inputValue, setInputValue] = useState('');
  const [inlineMessage, setInlineMessage] = useState<InlineMessage | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const execute = useTechCommand();

  // T 키로 input 포커스
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 't') return;
      if (document.activeElement instanceof HTMLInputElement) return;
      if (useInputLockStore.getState().locked) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const handleKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      inputRef.current?.blur();
      return;
    }

    if (e.key !== 'Enter') return;
    if (!inputValue.trim()) return;

    const result = await execute(inputValue);

    if (result.kind === 'exit') {
      setInputValue('');
      setInlineMessage(null);
      inputRef.current?.blur();
      return;
    }

    // Enter 누르면 무조건 입력상 클리어
    setInputValue('');

    if (result.kind === 'success') {
      setInlineMessage({ type: 'success', text: result.text });
    } else if (result.kind === 'error') {
      setInlineMessage({ type: 'error', text: result.text });
    } else if (result.kind === 'help') {
      setInlineMessage({ type: 'help', lines: result.lines });
    }
  };

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setInputValue(e.target.value);
      if (inlineMessage?.type !== 'help') setInlineMessage(null);
    },
    [inlineMessage],
  );

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    useInputLockStore.getState().lock();
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    useInputLockStore.getState().unlock();
  }, []);

  return (
    <div
      className={`${containerClass} relative w-[380px] border border-cyan-neon/40 px-3.5 py-3 overflow-hidden bg-[rgba(5,8,20,0.95)] shadow-[0_4px_16px_rgba(0,212,255,0.15)] cursor-text`}
      onClick={() => inputRef.current?.focus()}
    >
      {/* 스캔라인 오버레이 */}
      <div
        className="absolute inset-x-0 top-0 h-full pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, transparent 0%, rgba(0, 212, 255, 0.05) 50%, transparent 100%)',
          animation: 'scan-line 3s linear infinite',
        }}
      />

      {/* 헤더 */}
      <div
        className={`${lineClass(1)} flex justify-between items-center mb-2 font-mono-code text-[9px] tracking-[0.14em]`}
      >
        <span className="text-cyan-neon/55">● README.md</span>
        <span className="text-green-neon/70">CONNECTED</span>
      </div>

      {/* 본문 */}
      <div className="font-mono-code text-[11px] leading-[1.85] text-space-text">
        {/* 라인 1: 명령어 */}
        <div className={lineClass(1)}>
          <span className="text-green-neon">~/{user.username}</span>
          <span className="text-space-text/40"> $ </span>
          <span className="text-space-text/70">cat README.md</span>
        </div>

        {/* 라인 2: ## Profile */}
        <div className={`${lineClass(2)} mt-1.5`}>
          <span className="text-[#ff6b9d] font-medium">## </span>
          <span className="font-sans text-white font-bold">Profile</span>
        </div>

        {/* 라인 3: 프로필 내용 */}
        <div className={lineClass(3)}>
          {user.company && (
            <div>
              <span className="text-cyan-neon">- </span>
              <span className="inline-block min-w-[80px] text-space-muted/85">Company:</span>
              <span className="font-sans text-space-text">{user.company}</span>
            </div>
          )}
          {user.location && (
            <div>
              <span className="text-cyan-neon">- </span>
              <span className="inline-block min-w-[80px] text-space-muted/85">Location:</span>
              <span className="font-sans text-space-text">{user.location}</span>
            </div>
          )}
          {user.blog && user.blog.length > 0 && (
            <div>
              <span className="text-cyan-neon">- </span>
              <span className="inline-block min-w-[80px] text-space-muted/85">Blog:</span>
              <span className="text-green-neon">{user.blog}</span>
            </div>
          )}
        </div>

        {/* 라인 4: Tech Stack + 편집 안내 */}
        <div className={`${lineClass(4)} mt-[7px]`}>
          <div>
            <span className="text-[#ff6b9d] font-medium">## </span>
            <span className="font-sans text-white font-bold">Tech Stack</span>
          </div>
          <div className="flex flex-wrap gap-1 mt-[3px]">
            {techStack.map((item) => (
              <span
                key={item.techStackUuid}
                className="text-[10px] py-px px-[5px] font-pixel-lg inline-flex items-center gap-1"
                style={{
                  background: hexToRgba(item.color, 0.1),
                  border: `1px solid ${hexToRgba(item.color, 0.4)}`,
                  color: item.color,
                }}
              >
                <img
                  src={item.iconUrl}
                  alt=""
                  className="w-[10px] h-[10px] object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                {item.name}
              </span>
            ))}
          </div>
        </div>

        {/* 라인 5: 입력 영역 */}
        <div className={`${lineClass(5)} mt-1.5 pt-1.5 border-t border-dashed border-t-cyan-neon/15`}>
          {/* 인라인 메시지 */}
          {inlineMessage && (
            <div className="mt-1 font-mono-code text-[10px] leading-[1.5]">
              {inlineMessage.type === 'success' && (
                <div className="text-green-neon/80">✓ {inlineMessage.text}</div>
              )}
              {inlineMessage.type === 'error' && (
                <div className="text-[#ff7a8a]/85">{inlineMessage.text}</div>
              )}
              {inlineMessage.type === 'help' && (
                <div className="text-space-text/55 whitespace-pre">
                  {inlineMessage.lines.join('\n')}
                </div>
              )}
            </div>
          )}
          {/* 프롬프트 + 입력 */}
          <div className="flex items-center gap-[5px] font-mono-code">
            <span className="text-green-neon shrink-0">~/{user.username}</span>
            <span className="text-space-text/40 shrink-0">$</span>
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                setIsFocused(true);
                useInputLockStore.getState().lock();
              }}
              onBlur={() => {
                setIsFocused(false);
                useInputLockStore.getState().unlock();
              }}
              placeholder="press [T] to type"
              autoComplete="off"
              spellCheck={false}
              className="flex-1 bg-transparent border-none outline-none font-mono-code text-[11px] text-space-text/70 placeholder:text-space-text/20 placeholder:italic caret-cyan-neon"
            />
          </div>

          {/* 하단 힌트 영역 */}
          <div className="mt-1.5 text-[9px] text-space-text/30 font-mono-code tracking-[0.06em]">
            <span className="text-space-text/45">[T]</span>{' '}명령어 입력 ·{' '}
            <span className="text-space-text/45">tech help</span>{' '}도움말 ·{' '}
            <span className="text-space-text/45">[ESC]</span>{' '}종료
          </div>
        </div>
      </div>
    </div>
  );
}
