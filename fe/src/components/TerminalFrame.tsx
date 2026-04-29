// src/components/TerminalFrame.tsx
import type { ReactNode } from 'react';

interface TerminalFrameProps {
  children: ReactNode;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  className?: string;
}

export default function TerminalFrame({ children, headerLeft, headerRight, className = '' }: TerminalFrameProps) {
  return (
    <div className={`relative w-[min(560px,92vw)] cyber-panel-clip login-side-deco ${className}`}>
      {/* 배경 및 글로우 레이어 */}
      <div
        className="absolute inset-0 z-0"
        style={{
          background: 'linear-gradient(180deg, rgba(8,18,40,0.95) 0%, rgba(4,8,18,0.98) 100%)',
          border: '1.5px solid rgba(0,212,255,0.3)',
          boxShadow: 'inset 0 0 30px rgba(0,212,255,0.05), 0 0 50px rgba(0,0,0,0.5)',
        }}
      />

      <div className="relative z-10">
        {/* 상단 HUD 바 (선택 사항) */}
        {(headerLeft || headerRight) && (
          <div className="flex items-center justify-between px-[22px] pt-[16px] pb-3 border-b border-cyan-neon/15">
            <div className="flex items-center gap-2.5 font-mono-jb text-[10.5px] tracking-[0.14em] text-cyan-neon/70 uppercase">
              {headerLeft}
            </div>
            <div className="flex items-center gap-2.5 font-mono-jb text-[10.5px] tracking-[0.14em] text-cyan-neon/70 uppercase">
              {headerRight}
            </div>
          </div>
        )}

        {/* 메인 콘텐츠 영역 */}
        <div className="relative px-[38px] pt-[34px] pb-8 flex flex-col login-grid-overlay">{children}</div>
      </div>

      {/* 모서리 브래킷 장식 */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-neon opacity-60 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-neon opacity-60 pointer-events-none" />
    </div>
  );
}
