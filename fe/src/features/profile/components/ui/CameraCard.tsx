import { useEffect } from 'react';
import { KeyHints } from '../character';
import { useStarInteractionStore } from '../../stores/starInteractionStore';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';

interface CameraCardProps {
  viewMode: 'overhead' | 'shoulder';
  onToggle: () => void;
}

export default function CameraCard({ viewMode, onToggle }: CameraCardProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        useInputLockStore.getState().locked
      ) {
        return;
      }

      if (e.code === 'KeyV') onToggle();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onToggle]);

  const starMode = useStarInteractionStore((s) => s.mode);
  const repoMode = useRepoListInteractionStore((s) => s.mode);
  const isCloseup = starMode === 'closeup' || repoMode === 'closeup';

  if (isCloseup) return null;

  return (
    <div
      className="w-[240px] p-[3px] bg-[#1a2744] relative"
      style={{
        boxShadow: '0 0 0 2px #0a0e1f, 0 0 0 3px #ffd700, 0 0 0 5px #0a0e1f, 0 0 16px rgba(255, 215, 0, 0.2)',
      }}
    >
      {/* 상단 광택 라인 */}
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%)',
        }}
      />

      {/* 내부 */}
      <div className="px-2 py-1.5">
        {/* 헤더 */}
        <div className="flex justify-between items-center mb-[5px]">
          <span className="font-pixel text-[9px] text-[#ffd700] tracking-[0.12em] text-shadow-[1px_1px_0_#0a0e1f]">
            ▶ CAMERA
          </span>
        </div>

        {/* 세그먼트 토글 */}
        <div className="flex gap-[3px] p-[3px] bg-[#0a0e1f] border border-[#1a2744]">
          {(
            [
              { label: '전체', mode: 'overhead' as const },
              { label: '추적', mode: 'shoulder' as const },
            ] as const
          ).map(({ label, mode }) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                onClick={() => {
                  if (!active) onToggle();
                }}
                className={`flex-1 py-1 text-center border border-[#0a0e1f] font-pixel-lg font-bold text-[9px] outline-none ${
                  active ? 'bg-[#ffd700] text-[#0a0e1f] cursor-default' : 'bg-[#2d3a5c] text-white/50 cursor-pointer'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <KeyHints />
    </div>
  );
}
