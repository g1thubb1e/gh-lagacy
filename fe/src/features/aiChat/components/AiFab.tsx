import { useState } from "react";
import { useAiPanel } from "../hooks/useAiPanel";

export function AiFab() {
  const [isHovered, setIsHovered] = useState(false);
  const { mode, hasSession, open, minimize } = useAiPanel();

  const handleClick = () => {
    if (mode === "closed") {
      open();
    } else if (mode === "open") {
      minimize();
    } else {
      open(); // minimized -> restore
    }
  };

  // '대화중' 뱃지는 대화 세션이 있고 현재 최소화 상태일 때만 노출
  const showBadge = hasSession && mode === "minimized";

  const getTooltipText = () => {
    if (mode === "open") return "AI 어시스턴트 최소화";
    if (mode === "minimized") return "AI 대화 복원하기";
    return "AI 어시스턴트와 대화하기";
  };

  return (
    <div className="fixed bottom-6 right-6 z-[60] pointer-events-auto flex items-center justify-center">
      <button
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label="AI 어시스턴트 토글"
        className="
          relative w-14 h-14 rounded-full flex items-center justify-center
          bg-[rgba(39,41,56,0.65)] backdrop-blur-xl border border-white/5
          shadow-[0_8px_32px_rgba(0,0,0,0.5)] cursor-pointer group transition-all duration-300
          hover:scale-105 hover:bg-[rgba(39,41,56,0.8)]
        "
      >
        {/* aurora orb & halo */}
        <span className="relative w-10 h-10 shrink-0 grid place-items-center" aria-hidden="true">
          <span className="aurora-halo" />
          <span
            className="relative w-[28px] h-[28px] rounded-full"
            style={{
              background:
                'radial-gradient(circle at 30% 30%, oklch(0.95 0.02 230) 0%, oklch(0.55 0.14 240) 55%, oklch(0.25 0.10 270) 100%)',
              boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.18), 0 0 18px oklch(0.78 0.14 220 / .45)',
            }}
          />
          <span
            className="absolute top-[4px] right-[4px] w-1 h-1 rounded-full bg-white/80"
            style={{ filter: 'blur(.4px)' }}
          />
        </span>

        {/* '대화중' 뱃지 */}
        {showBadge && (
          <span
            className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-term-prompt animate-pulse border border-[#0a0b14]"
            title="대화 중"
          />
        )}

        {/* 툴팁 */}
        {isHovered && (
          <span
            className="
              absolute -top-10 right-0
              bg-[rgba(46,48,65,0.85)] backdrop-blur-md border border-white/10 rounded-md
              px-2.5 py-1 text-[10.5px] font-mono text-white/90 whitespace-nowrap
              shadow-lg pointer-events-none transition-opacity duration-200
            "
          >
            {getTooltipText()}
          </span>
        )}
      </button>
    </div>
  );
}
