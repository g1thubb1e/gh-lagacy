import { DevUnitAvatar } from './DevUnitAvatar';

interface Props {
  onMinimize: () => void;
  onClose: () => void;
  thinking: boolean;
}

export function AiPanelHeader({ onMinimize, onClose, thinking }: Props) {
  return (
    <header className="flex items-center gap-3 px-4 py-3.5 border-b border-term-line bg-black/[.18]">
      <DevUnitAvatar size={30} thinking={thinking} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 font-mono text-[10.5px] text-term-ink-dim tracking-[.12em] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-term-prompt shrink-0" />
          <span className="text-term-ink">DEV-UNIT</span>
          <span>online</span>
          <span>·</span>
          <span>v0.4</span>
        </div>
        <div className="flex items-baseline gap-1.5 font-mono text-[15px] font-semibold text-term-ink">
          <span className="text-term-prompt">{'>'}</span>
          <span>궁금한게 있으신가요?</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onMinimize}
          aria-label="패널 최소화"
          title="최소화"
          className="w-7 h-7 rounded-md border border-term-line/50 flex items-center justify-center text-term-ink-dim cursor-pointer transition-colors hover:bg-white/5 hover:text-white"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <line x1="4" y1="10" x2="14" y2="10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="패널 닫기"
          title="닫기"
          className="w-7 h-7 rounded-md border border-term-line/50 flex items-center justify-center text-term-ink-dim cursor-pointer transition-colors hover:bg-white/5 hover:text-white"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4 L14 14 M14 4 L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
      </div>
    </header>
  );
}
