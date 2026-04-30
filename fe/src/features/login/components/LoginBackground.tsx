// src/features/login/LoginBackground.tsx
import type { RefObject } from 'react';

interface LoginBackgroundProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  nebulasRef: RefObject<HTMLDivElement | null>;
  // 스캔 및 글리치 ref 추가
  scanSweepRef: RefObject<HTMLDivElement | null>;
  glitchFlashRef: RefObject<HTMLDivElement | null>;
}

export default function LoginBackground({ canvasRef, nebulasRef, scanSweepRef, glitchFlashRef }: LoginBackgroundProps) {
  return (
    <>
      {/* 배경 레이어들 */}
      <div className="fixed inset-0 pointer-events-none z-0 login-bg-radial" />
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />

      <div ref={nebulasRef}>
        <div
          data-nebula
          className="fixed top-[-200px] left-[-200px] w-[700px] h-[700px] rounded-full pointer-events-none z-0 blur-[130px] transition-transform duration-[600ms] ease-out login-nebula-purple"
        />
        <div
          data-nebula
          className="fixed bottom-[-100px] right-[-100px] w-[500px] h-[500px] rounded-full pointer-events-none z-0 blur-[130px] transition-transform duration-[600ms] ease-out login-nebula-cyan"
        />
      </div>

      <div className="fixed inset-0 pointer-events-none z-[5] login-scanlines" />

      {/* ── 전체 화면 스캔 오버레이 (추가) ── */}
      <div ref={scanSweepRef} className="login-sweep fixed inset-x-0 pointer-events-none z-[20]" />
      <div ref={glitchFlashRef} className="login-glitch fixed inset-0 pointer-events-none z-[20]" />

      {/* 전역 코너 마크 */}
      <div className="fixed top-3 left-3 w-7 h-7 opacity-25 z-[2] border-t border-l border-cyan-neon" />
      <div className="fixed top-3 right-3 w-7 h-7 opacity-25 z-[2] border-t border-r border-cyan-neon" />
      <div className="fixed bottom-3 left-3 w-7 h-7 opacity-25 z-[2] border-b border-l border-cyan-neon" />
      <div className="fixed bottom-3 right-3 w-7 h-7 opacity-25 z-[2] border-b border-r border-cyan-neon" />
    </>
  );
}
