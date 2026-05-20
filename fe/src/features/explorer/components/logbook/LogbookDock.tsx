import { useState } from 'react';

interface LogbookDockProps {
  onOpenLogbook: () => void;
  logbookDisabled?: boolean;
}

export function LogbookDock({ onOpenLogbook, logbookDisabled = false }: LogbookDockProps) {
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
          onClick={(e) => {
            if (logbookDisabled) {
              e.preventDefault();
              return;
            }
            onOpenLogbook();
          }}
          aria-disabled={logbookDisabled}
          className={`dock-btn relative group h-14 pl-3 pr-5 rounded-2xl flex items-center gap-3 bg-[rgba(39,41,56,0.55)] backdrop-blur-xl border border-white/5 text-left shadow-lg transition-all ${logbookDisabled ? 'opacity-40 cursor-not-allowed grayscale' : 'hover:cursor-pointer'}`}
        >
          {/* miniature book icon */}
          <span className="relative w-8.5 h-10 shrink-0" aria-hidden="true">
            <span
              className="absolute inset-0 rounded-[3px]"
              style={{
                background: 'linear-gradient(135deg, oklch(0.32 0.05 250), oklch(0.18 0.04 245))',
                boxShadow: 'inset 0 0 0 1px oklch(0.78 0.10 80 / .35), 0 6px 14px -8px rgba(0,0,0,.7)',
              }}
            />
            <span className="absolute left-1.25 right-1.25 top-1.75 bottom-1.75 border border-[oklch(0.78_0.10_80/.4)] rounded-[1px]" />
            <span className="absolute left-1.25 right-1.25 top-4.5 h-px bg-[oklch(0.78_0.10_80/.5)]" />
            <span className="absolute left-1.25 right-1.25 top-5.5 h-px bg-[oklch(0.78_0.10_80/.3)]" />
            <span className="absolute -right-px top-1 w-0.75 h-2.5 bg-[oklch(0.55_0.16_25)]" />
          </span>
          <span className="flex flex-col">
            <span className="font-mono text-[9.5px] tracking-[0.22em] text-white/50">LOGBOOK</span>
            <span className="font-sans text-[14px] text-white font-medium leading-tight">로그북</span>
          </span>


          {hover === 'log' && (
            <span className="absolute -top-10 left-2 ink-line bg-[#0a0b10] border border-white/20 rounded-[6px] px-3 py-1.5 text-[11px] font-mono text-white font-medium whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.8)] z-50">
              {logbookDisabled ? '데이터 실시간 준비 중입니다' : 'GitHub 통계를 책으로 펼치기'}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
