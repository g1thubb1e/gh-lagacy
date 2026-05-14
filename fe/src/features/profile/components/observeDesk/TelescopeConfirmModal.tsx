// src/features/profile/components/observeDesk/TelescopeConfirmModal.tsx
import { useEffect, useRef, useState } from 'react';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';

interface TelescopeConfirmModalProps {
  username: string;
}

/**
 * 망원경 → 레포 탐색 진입 전 확인 모달.
 *
 * IntroOverlay와 동일한 디자인 토큰(우주비행사 + RPG 대사창)을 쓰되
 * 모달 형태(중앙 카드, dim backdrop, 확인/취소 두 버튼)로 동작합니다.
 *
 * mode === 'confirming' 일 때만 마운트되며,
 *   - 확인 → startTransition() → TelescopeTransition이 페이드 + navigate
 *   - 취소 → cancelConfirm() → mode='idle'
 *   - ESC → useInteractionKeys에서 cancelConfirm 처리
 */
export default function TelescopeConfirmModal({ username }: TelescopeConfirmModalProps) {
  const mode = useTelescopeInteractionStore((s) => s.mode);
  const cancelConfirm = useTelescopeInteractionStore((s) => s.cancelConfirm);
  const startTransition = useTelescopeInteractionStore((s) => s.startTransition);
  const firedRef = useRef(false);
  const [isVisible, setIsVisible] = useState(false);

  const handleConfirm = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    startTransition();
  };

  const handleCancel = () => {
    cancelConfirm();
  };

  // 모달이 새로 열릴 때 firedRef 리셋 + 다음 프레임에 visible → 스르륵 등장
  useEffect(() => {
    if (mode === 'confirming') {
      firedRef.current = false;
      const raf = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setIsVisible(false);
  }, [mode]);

  // Enter로 확인
  useEffect(() => {
    if (mode !== 'confirming') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleConfirm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mode !== 'confirming') return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="telescope-confirm-title"
      className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md transition-all duration-300 ease-out ${
        isVisible ? 'bg-black/60 opacity-100' : 'bg-black/0 opacity-0'
      }`}
      onClick={handleCancel}
    >
      <div
        className={`flex items-end gap-6 px-8 transition-all duration-300 ease-out ${
          isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-2'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 좌측: 우주비행사 캐릭터 (추후 교체 예정) */}
        <img
          src="/DefaultProfile.png"
          alt="astronaut"
          className="w-[220px] max-h-[60vh] object-contain drop-shadow-[0_0_30px_rgba(0,212,255,0.3)] pointer-events-none select-none"
        />

        {/* 우측: RPG 대사창 */}
        <div
          className="relative flex flex-col gap-4 px-8 py-6 min-w-[440px] max-w-[560px] rounded-md border border-cyan-neon/40 bg-space-bg/85 backdrop-blur-sm"
          style={{
            boxShadow: '0 0 24px rgba(0, 212, 255, 0.15), inset 0 0 12px rgba(0, 212, 255, 0.05)',
          }}
        >
          {/* 이름표 */}
          <div id="telescope-confirm-title" className="text-cyan-neon text-sm font-pixel font-semibold tracking-wide">
            ▸ {username}
          </div>

          {/* 메인 텍스트 */}
          <div className="text-space-text text-lg leading-relaxed font-sans">
            망원경으로 <span className="text-cyan-neon font-semibold">레포 우주</span>를 탐색하러 갈까?
          </div>

          {/* 버튼 영역 */}
          <div className="flex justify-end gap-3 mt-2">
            <button
              onClick={handleCancel}
              className="px-5 py-2 rounded-md border border-space-muted/40 bg-transparent text-space-muted hover:text-space-text hover:border-space-muted/70 transition cursor-pointer font-sans text-sm"
            >
              취소
            </button>
            <button
              onClick={handleConfirm}
              className="px-5 py-2 rounded-md border-2 border-cyan-neon/60 bg-cyan-neon/10 text-cyan-neon hover:bg-cyan-neon/20 hover:border-cyan-neon transition cursor-pointer font-sans text-sm font-semibold"
              style={{ boxShadow: '0 0 12px rgba(0, 212, 255, 0.4)' }}
            >
              탐색하기 ↵
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
