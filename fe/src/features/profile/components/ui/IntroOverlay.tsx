import { useEffect, useRef, useState } from 'react';

interface IntroOverlayProps {
  username: string;
  onFadeStart: () => void;
  onFinished: () => void;
}

export default function IntroOverlay({ username, onFadeStart, onFinished }: IntroOverlayProps) {
  const [isFadingOut, setIsFadingOut] = useState(false);
  const firedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  const handleProceed = () => {
    if (firedRef.current) return;
    firedRef.current = true;

    onFadeStart();
    setIsFadingOut(true);

    timerRef.current = window.setTimeout(() => {
      onFinished();
    }, 700);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        handleProceed();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md transition-opacity duration-700 ease-in-out ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex items-end justify-center gap-8 px-12 w-full max-w-6xl">
        {/* 좌측: 우주비행사 캐릭터 */}
        <div className="flex-1 flex justify-end">
          <img
            src="/DefaultProfile.png"
            alt="astronaut"
            className="w-[400px] max-h-[80vh] object-contain drop-shadow-[0_0_40px_rgba(0,212,255,0.3)]"
          />
        </div>

        {/* 우측: RPG 대사창 */}
        <div className="flex-1 flex justify-start pb-12">
          <div
            className="relative flex flex-col gap-3 px-8 py-6 min-w-[480px] max-w-[600px] rounded-md border border-cyan-neon/40 bg-space-bg/85 backdrop-blur-sm"
            style={{ boxShadow: '0 0 24px rgba(0, 212, 255, 0.15), inset 0 0 12px rgba(0, 212, 255, 0.05)' }}
          >
            {/* 이름표 */}
            <div className="text-cyan-neon text-sm font-pixel font-semibold tracking-wide">
              ▸ {username}
            </div>

            {/* 메인 텍스트 */}
            <div className="text-space-text text-lg leading-relaxed font-sans">
              여기가 <span className="text-cyan-neon font-semibold">{username}</span>님의 우주야.<br />
              천천히 둘러봐.
            </div>

            {/* ENTER 버튼 */}
            <button
              onClick={handleProceed}
              className="absolute right-4 bottom-4 w-14 h-14 rounded-full border-2 border-cyan-neon/60 bg-cyan-neon/10 flex flex-col items-center justify-center hover:bg-cyan-neon/20 hover:border-cyan-neon transition cursor-pointer"
              style={{ boxShadow: '0 0 12px rgba(0, 212, 255, 0.4)' }}
            >
              <span className="font-pixel text-cyan-neon text-lg leading-none mt-1">↵</span>
              <span className="font-pixel text-cyan-neon text-[8px] leading-none mt-0.5">ENT</span>
            </button>

            {/* 넘어가기 텍스트 */}
            <div
              onClick={handleProceed}
              className="absolute -bottom-7 right-2 text-xs text-space-muted/70 hover:text-space-muted cursor-pointer transition-colors"
            >
              넘어가기 ✨
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
