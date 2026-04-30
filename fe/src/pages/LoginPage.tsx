// src/pages/LoginPage.tsx

import '../features/login/styles/login.css';

import { useRef, useEffect } from 'react';

import { useStarfield } from '../features/login/hooks/useStarfield';
import { useBootAnimation } from '../features/login/hooks/useBootAnimation';
import { useAuthSequence } from '../features/login/hooks/useAuthSequence';

import LoginBackground from '../features/login/components/LoginBackground';
import LoginStatus from '../features/login/components/LoginStatus';
import LoginPanel from '../features/login/components/LoginPanel';

export default function LoginPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const viewPromptRef = useRef<HTMLDivElement>(null);
  const viewLoadingRef = useRef<HTMLDivElement>(null);
  const scanSweepRef = useRef<HTMLDivElement>(null);
  const glitchFlashRef = useRef<HTMLDivElement>(null);
  const nebulasRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const cancelledRef = useRef(false);
  const bootCancelledRef = useRef(false);
  const intervalsRef = useRef<number[]>([]);

  useEffect(() => {
    cancelledRef.current = false;
    bootCancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      bootCancelledRef.current = true;
    };
  }, []);

  useStarfield(canvasRef, nebulasRef);
  useBootAnimation(heroRef, viewPromptRef, viewLoadingRef, intervalsRef, bootCancelledRef);
  const handleAuth = useAuthSequence(
    btnRef,
    scanSweepRef,
    glitchFlashRef,
    viewPromptRef,
    cancelledRef,
    bootCancelledRef,
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-space-bg text-space-text font-sans">
      {/* 1. Background에 스캔 관련 ref 전달 */}
      <LoginBackground
        canvasRef={canvasRef}
        nebulasRef={nebulasRef}
        scanSweepRef={scanSweepRef}
        glitchFlashRef={glitchFlashRef}
      />
      <LoginStatus />

      <div className="relative z-[9] w-full h-full flex flex-col items-center justify-center">
        {/* 로고 */}
        <div
          className="flex items-center gap-2.5 mt-[50px] mb-[22px] font-display text-[50px] font-bold text-white tracking-[0.06em]"
          style={{
            textShadow: '0 0 30px rgba(0,212,255,0.5), 0 0 60px rgba(0,212,255,0.2)',
          }}
        >
          <span className="text-[50px] inline-block font-sans" style={{ animation: 'var(--animate-login-orbit)' }}>
            🛰
          </span>
          GitHubble
        </div>

        <LoginPanel
          heroRef={heroRef}
          viewPromptRef={viewPromptRef}
          viewLoadingRef={viewLoadingRef}
          btnRef={btnRef}
          onAuth={handleAuth}
        />
      </div>
    </div>
  );
}
