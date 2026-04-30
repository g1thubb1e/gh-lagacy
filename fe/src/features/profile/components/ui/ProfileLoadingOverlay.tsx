// src/features/profile/ProfileLoadingOverlay.tsx
import { useEffect, useRef, useState } from 'react';
import { sleep, STEPS, SPIN_CHARS } from '../../../login/utils/loginUtils';
import TerminalFrame from '../../../../components/TerminalFrame';

interface ProfileLoadingOverlayProps {
  onFadeStart: () => void;
  onFinished: () => void;
}

export default function ProfileLoadingOverlay({ onFadeStart, onFinished }: ProfileLoadingOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const intervalsRef = useRef<number[]>([]);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    const runSequence = async () => {
      const container = containerRef.current;
      if (!container) return;

      const addLine = (cls: string, inner = '') => {
        const el = document.createElement('div');
        el.className = 'login-line ' + cls;
        el.innerHTML = inner;
        container.appendChild(el);
        requestAnimationFrame(() => el.classList.add('is-vis'));
        return el;
      };

      await sleep(100);
      if (isCancelled) return;

      addLine('is-prompt-m', '<span class="login-acc-m">auth.granted</span> · initializing universe...');
      await sleep(220);
      if (isCancelled) return;

      for (let i = 0; i < STEPS.length; i++) {
        if (isCancelled) return;
        const s = STEPS[i];
        const sLine = addLine('is-out', `<span class="login-acc-c">${SPIN_CHARS[0]}</span> ${s.msg}`);
        sLine.classList.add('is-vis');

        let si = 0;
        const spinId = window.setInterval(() => {
          si = (si + 1) % SPIN_CHARS.length;
          sLine.innerHTML = `<span class="login-acc-c">${SPIN_CHARS[si]}</span> ${s.msg}`;
        }, 80);
        intervalsRef.current.push(spinId);

        await sleep(900 + i * 150);

        clearInterval(spinId);
        if (isCancelled) return;
        sLine.innerHTML = `<span class="login-acc-g">${s.done}</span>`;
        await sleep(120);
      }

      if (isCancelled) return;
      await sleep(200);
      addLine('is-blank');
      const finalLine = addLine('is-ok');
      finalLine.classList.add('is-vis');

      const text = '🚀 우주 탐험을 시작합니다... launching';
      for (let i = 0; i < text.length; i++) {
        if (isCancelled) return;
        finalLine.innerHTML = text.slice(0, i + 1) + '<span class="login-cursor"></span>';
        await sleep(30 + Math.random() * 15);
      }
      if (isCancelled) return;
      finalLine.innerHTML = text;

      await sleep(300);
      if (isCancelled) return;
      addLine('is-dim', '# rendering 3D environment...');

      // 캔버스 렌더링 시간을 벌어주기 위해 대기 후 오버레이 페이드 아웃
      await sleep(1000);
      if (isCancelled) return;
      onFadeStart();
      setIsFadingOut(true);

      await sleep(700);
      if (isCancelled) return;
      onFinished();
    };

    runSequence();

    return () => {
      isCancelled = true;
      intervalsRef.current.forEach(clearInterval);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-700 ease-in-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ background: '#060810' }}
    >
      <TerminalFrame
        headerLeft={
          <>
            <span
              className="w-[5px] h-[5px] rounded-full bg-cyan-neon"
              style={{
                boxShadow: '0 0 8px var(--color-cyan-neon)',
                animation: 'var(--animate-login-blink-fast)',
              }}
            />
            <span>INITIALIZING_SESSION</span>
          </>
        }
        headerRight={
          <>
            <span>STATUS</span>
            <span className="text-cyan-neon/25">·</span>
            <span>LOADING</span>
          </>
        }
      >
        <div ref={containerRef} className="flex flex-col relative z-10 w-full h-full" />
      </TerminalFrame>
    </div>
  );
}
