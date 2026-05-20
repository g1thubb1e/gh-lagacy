import { useState } from 'react';

interface LogbookDockProps {
  onOpenLogbook: () => void;
}

export function LogbookDock({ onOpenLogbook }: LogbookDockProps) {
  const [hover, setHover] = useState<string | null>(null);

  return (
    <div className="fixed bottom-6 left-6 z-30 pointer-events-auto flex flex-col items-start gap-3">
      {/* Tooltip rail */}
      <div className="font-mono text-[9.5px] tracking-[0.22em] text-white/50 pl-1">CONSOLE / 좌측 콘솔</div>

      <div className="flex items-end gap-3">
        {/* Logbook */}
        <button
          onMouseEnter={() => setHover('log')}
          onMouseLeave={() => setHover(null)}
          onClick={onOpenLogbook}
          className="dock-btn relative group h-[56px] pl-3 pr-5 rounded-2xl flex items-center gap-3 bg-[rgba(39,41,56,0.55)] backdrop-blur-xl border border-white/5 text-left shadow-lg hover:cursor-pointer"
        >
          {/* miniature book icon */}
          <span className="relative w-[34px] h-[40px] shrink-0" aria-hidden="true">
            <span
              className="absolute inset-0 rounded-[3px]"
              style={{
                background: 'linear-gradient(135deg, oklch(0.32 0.05 250), oklch(0.18 0.04 245))',
                boxShadow: 'inset 0 0 0 1px oklch(0.78 0.10 80 / .35), 0 6px 14px -8px rgba(0,0,0,.7)',
              }}
            />
            <span className="absolute left-[5px] right-[5px] top-[7px] bottom-[7px] border border-[oklch(0.78_0.10_80/.4)] rounded-[1px]" />
            <span className="absolute left-[5px] right-[5px] top-[18px] h-px bg-[oklch(0.78_0.10_80/.5)]" />
            <span className="absolute left-[5px] right-[5px] top-[22px] h-px bg-[oklch(0.78_0.10_80/.3)]" />
            <span className="absolute -right-px top-[4px] w-[3px] h-[10px] bg-[oklch(0.55_0.16_25)]" />
          </span>
          <span className="flex flex-col">
            <span className="font-mono text-[9.5px] tracking-[0.22em] text-white/50">LOGBOOK</span>
            <span className="font-sans text-[14px] text-white font-medium leading-tight">로그북</span>
          </span>
          <span className="ml-1 font-mono text-[9.5px] text-white/50 px-1.5 py-[2px] rounded border border-white/10">
            L
          </span>

          {hover === 'log' && (
            <span className="absolute -top-9 left-2 ink-line bg-[rgba(46,48,65,0.7)] backdrop-blur-md border border-white/10 rounded-md px-2.5 py-1 text-[10.5px] font-mono text-white/80 whitespace-nowrap">
              GitHub 통계를 책으로 펼치기
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
