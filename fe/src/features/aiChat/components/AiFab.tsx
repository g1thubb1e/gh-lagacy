import { Sparkles } from "lucide-react";
import { useAiPanel } from "../hooks/useAiPanel";
import { DevUnitAvatar } from "./DevUnitAvatar";

interface Props {
  thinking?: boolean;
}

export function AiFab({ thinking = false }: Props) {
  const { mode, hasSession, open, minimize } = useAiPanel();

  const handleClick = () => {
    if (mode === "open") {
      minimize();
    } else {
      open();
    }
  };

  const isOpen = mode === "open";
  const isMinimized = mode === "minimized";

  return (
    <div className="fixed bottom-6 right-6 z-[10001] pointer-events-auto flex items-center justify-center">
      <button
        onClick={handleClick}
        aria-label="AI 어시스턴트 토글"
        className="
          relative flex items-center overflow-hidden h-14 cursor-pointer
          bg-[rgba(39,41,56,0.65)] backdrop-blur-xl border
          shadow-[0_8px_32px_rgba(0,0,0,0.5)]
          transition-[width,border-radius,border-color] duration-[400ms] ease-[cubic-bezier(0.4,0,0.2,1)]
          hover:bg-[rgba(39,41,56,0.8)]
        "
        style={{
          width: isOpen ? '3.5rem' : '15rem',
          borderRadius: isOpen ? '50%' : '1rem',
          borderColor: isMinimized ? 'rgba(106,153,85,0.3)' : 'rgba(255,255,255,0.1)',
        }}
      >
        {/* orb — open 상태에서만 보임 */}
        <span
          className="absolute inset-0 flex items-center justify-center transition-opacity duration-200"
          style={{ opacity: isOpen ? 1 : 0 }}
          aria-hidden="true"
        >
          <span className="aurora-halo" />
          <Sparkles
            size={26}
            strokeWidth={1.5}
            style={{
              color: '#C4DCFF',
              filter: 'drop-shadow(0 0 5px rgba(160,200,255,0.9)) drop-shadow(0 0 12px rgba(120,160,255,0.55))',
            }}
          />
        </span>

        {/* pill 콘텐츠 — closed/minimized 에서만 보임 */}
        <span
          className="flex items-center gap-3 px-4 pr-5 w-full transition-opacity duration-200"
          style={{ opacity: isOpen ? 0 : 1 }}
          aria-hidden={isOpen}
        >
          <DevUnitAvatar size={32} thinking={isMinimized && thinking} />
          <span className="flex flex-col items-start shrink-0">
            <span className="font-mono text-[9.5px] tracking-[0.22em] text-white/50 uppercase">AGENT</span>
            <span className="font-sans text-[14px] text-white font-medium leading-tight">
              {isMinimized && hasSession ? '대화 이어가기' : 'AI 어시스턴트'}
            </span>
          </span>
        </span>
      </button>
    </div>
  );
}
