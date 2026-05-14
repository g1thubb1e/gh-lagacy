import { useEffect, useRef, useState } from 'react';

interface ReturnToastProps {
  username: string;
  onFadeStart: () => void;
  onFinished: () => void;
}

export default function ReturnToast({ username, onFadeStart, onFinished }: ReturnToastProps) {
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const firedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const handleDismiss = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (firedRef.current) return;
    firedRef.current = true;

    setFadingOut(true);
    onFadeStart();

    timerRef.current = window.setTimeout(() => {
      onFinished();
    }, 500);
  };

  useEffect(() => {
    // 마운트 직후 페이드인
    const mountTimer = window.setTimeout(() => setVisible(true), 16);

    // 1.5초 후 자동 페이드아웃
    timerRef.current = window.setTimeout(() => {
      handleDismiss();
    }, 1000);

    return () => {
      clearTimeout(mountTimer);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isShowing = visible && !fadingOut;

  return (
    <div className="fixed top-8 left-0 right-0 z-50 flex justify-center pointer-events-none">
      <div
        onClick={handleDismiss}
        className="cursor-pointer pointer-events-auto"
        style={{
          opacity: isShowing ? 1 : 0,
          transform: `translateY(${isShowing ? '0' : '-8px'})`,
          transition: 'opacity 300ms ease, transform 300ms ease',
        }}
      >
        <div
          className="flex items-center gap-3 px-5 py-3 rounded-md border border-cyan-400/30 bg-slate-900/85 backdrop-blur-sm whitespace-nowrap"
          style={{ boxShadow: '0 0 16px rgba(0, 212, 255, 0.15)' }}
        >
          <span className="text-cyan-400 text-lg">✨</span>
          <span className="text-slate-100 text-sm font-sans">
            돌아오신 걸 환영합니다, <span className="text-cyan-400 font-semibold">{username}</span>님
          </span>
        </div>
      </div>
    </div>
  );
}
