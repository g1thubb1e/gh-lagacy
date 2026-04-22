import type { RefObject } from 'react';

interface LoginPanelProps {
  heroRef: RefObject<HTMLDivElement | null>;
  viewPromptRef: RefObject<HTMLDivElement | null>;
  viewLoadingRef: RefObject<HTMLDivElement | null>;
  scanSweepRef: RefObject<HTMLDivElement | null>;
  glitchFlashRef: RefObject<HTMLDivElement | null>;
  btnRef: RefObject<HTMLButtonElement | null>;
  onAuth: () => void;
}

export default function LoginPanel({
  heroRef,
  viewPromptRef,
  viewLoadingRef,
  scanSweepRef,
  glitchFlashRef,
  btnRef,
  onAuth,
}: LoginPanelProps) {
  return (
    <div
      className="relative w-[min(560px,92vw)] rounded-[4px] overflow-hidden backdrop-blur-[24px]"
      style={{
        background: 'linear-gradient(180deg, rgba(8,14,30,0.92) 0%, rgba(6,10,22,0.92) 100%)',
        border: '1px solid rgba(0,212,255,0.22)',
        boxShadow:
          '0 0 0 1px rgba(0,212,255,0.04), 0 0 60px rgba(0,212,255,0.08), inset 0 0 60px rgba(0,212,255,0.025), 0 32px 80px rgba(0,0,0,0.7)',
      }}
    >
      {/* HUD 브래킷 — 네 모서리 */}
      <span className="absolute top-2 left-2 w-4 h-4 z-[3] pointer-events-none border-t-[1.5px] border-l-[1.5px] border-cyan-neon" />
      <span className="absolute top-2 right-2 w-4 h-4 z-[3] pointer-events-none border-t-[1.5px] border-r-[1.5px] border-cyan-neon" />
      <span className="absolute bottom-2 left-2 w-4 h-4 z-[3] pointer-events-none border-b-[1.5px] border-l-[1.5px] border-cyan-neon" />
      <span className="absolute bottom-2 right-2 w-4 h-4 z-[3] pointer-events-none border-b-[1.5px] border-r-[1.5px] border-cyan-neon" />

      {/* 상단 HUD 바 */}
      <div
        className="relative flex items-center justify-between px-[22px] pt-[14px] pb-3 border-b border-cyan-neon/10 login-hud-underline"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,212,255,0.06) 0%, transparent 40%, transparent 60%, rgba(0,212,255,0.06) 100%)',
        }}
      >
        <div className="flex items-center gap-2.5 font-mono-jb text-[10.5px] tracking-[0.14em] text-cyan-neon/70 uppercase">
          <span
            className="w-[5px] h-[5px] rounded-full bg-cyan-neon"
            style={{
              boxShadow: '0 0 8px var(--color-cyan-neon)',
              animation: 'var(--animate-login-blink-fast)',
            }}
          />
          <span>AUTH_MODULE</span>
          <span className="text-cyan-neon/25">//</span>
          <span className="text-space-text/55 tracking-[0.1em]">GH-4096</span>
        </div>
        <div className="flex items-center gap-2.5 font-mono-jb text-[10.5px] tracking-[0.14em] text-cyan-neon/70 uppercase">
          <span>SEC_CH</span>
          <span className="text-cyan-neon/25">·</span>
          <span>v2.4.1</span>
        </div>
      </div>

      {/* 카드 본문 */}
      <div className="relative px-[38px] pt-[34px] pb-8 flex flex-col login-grid-overlay login-tick-marks">
        {/* 스캔 오버레이들 */}
        <div ref={scanSweepRef} className="login-sweep absolute inset-0 pointer-events-none z-[4]" />
        <div ref={glitchFlashRef} className="login-glitch absolute inset-0 pointer-events-none z-[4]" />

        {/* 히어로 */}
        <div
          ref={heroRef}
          className="relative z-[1] font-sans font-semibold text-white leading-[1.22] tracking-[-0.02em] mb-7 whitespace-pre-wrap"
          style={{
            fontSize: 'clamp(26px, 4vw, 36px)',
            textShadow: '0 0 40px rgba(255,255,255,0.12)',
            minHeight: '88px',
          }}
        />

        {/* 콘솔 — 높이 락 */}
        <div className="relative z-[1] mb-6" style={{ minHeight: '148px' }}>
          <div
            ref={viewPromptRef}
            className="absolute inset-0 flex flex-col opacity-0 pointer-events-none transition-opacity duration-[350ms]"
          />
          <div
            ref={viewLoadingRef}
            className="absolute inset-0 flex flex-col opacity-0 pointer-events-none transition-opacity duration-[350ms]"
          />
        </div>

        {/* 디바이더 */}
        <div className="relative z-[1] w-full h-px mb-[22px] login-divider" />

        {/* 버튼 */}
        <button
          ref={btnRef}
          onClick={onAuth}
          className="relative z-[1] w-full flex items-center justify-center gap-[11px] px-7 py-[15px] text-[#e0e8ff] text-[15px] font-medium tracking-[0.01em] cursor-pointer rounded-[4px] mb-3.5 overflow-hidden transition-[transform,box-shadow,border-color,background] duration-[180ms] ease-out hover:scale-[1.02] active:scale-[0.99] disabled:opacity-40 disabled:cursor-default disabled:scale-100"
          style={{
            background: '#111520',
            border: '1px solid rgba(0,212,255,0.25)',
            boxShadow: '0 0 24px rgba(0,212,255,0.1), inset 0 1px 0 rgba(255,255,255,0.04)',
          }}
          onMouseEnter={(e) => {
            if (e.currentTarget.disabled) return;
            e.currentTarget.style.borderColor = 'rgba(0,212,255,0.6)';
            e.currentTarget.style.background = '#161c2e';
            e.currentTarget.style.boxShadow =
              '0 0 40px rgba(0,212,255,0.28), 0 0 80px rgba(0,212,255,0.1), inset 0 1px 0 rgba(0,212,255,0.08)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(0,212,255,0.25)';
            e.currentTarget.style.background = '#111520';
            e.currentTarget.style.boxShadow = '0 0 24px rgba(0,212,255,0.1), inset 0 1px 0 rgba(255,255,255,0.04)';
          }}
        >
          <svg className="w-[18px] h-[18px] fill-[#c8d8ff] flex-shrink-0" viewBox="0 0 16 16">
            <path
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38
                0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13
                -.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66
                .07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15
                -.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27
                .68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12
                .51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48
                0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
            />
          </svg>
          Continue with GitHub
        </button>

        <div className="relative z-[1] text-center text-[11px] text-space-muted/45 font-mono-jb tracking-[0.04em]">
          공개 프로필 데이터만 읽습니다 · read-only
        </div>
      </div>
    </div>
  );
}
