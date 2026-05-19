interface Props {
  onClose: () => void;
  onMinimize: () => void;
}

export function AiPanelHeader({ onClose, onMinimize }: Props) {
  return (
    <header className="flex items-center gap-3 px-4 py-3.5 border-b border-term-line bg-black/[.18]">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5 font-mono text-[10px] text-term-ink-dim tracking-[.12em] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-term-prompt shrink-0" />
          <span className="text-term-ink">DEV-UNIT</span>
          <span>online</span>
          <span>·</span>
          <span>v0.4</span>
        </div>
        <div className="flex items-baseline gap-1.5 font-mono text-[15px] font-semibold text-term-ink">
          <span className="text-term-prompt">{">"}</span>
          <span>도울 일이 있어?</span>
          <span className="inline-block w-1.5 h-3 bg-term-ink ml-0.5 -mb-px animate-term-blink" />
        </div>
      </div>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onMinimize}
          aria-label="패널 최소화"
          title="최소화"
          className="
            w-6 h-6 border border-term-line bg-transparent
            text-term-ink-dim text-[13px] leading-none
            flex items-center justify-center
            cursor-pointer transition-colors
            hover:text-term-ink hover:border-term-ink-dim hover:bg-white/[.03]
          "
        >
          −
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="패널 닫기"
          title="닫기"
          className="
            w-6 h-6 border border-term-line bg-transparent
            text-term-ink-dim text-[13px] leading-none
            flex items-center justify-center
            cursor-pointer transition-colors
            hover:text-term-ink hover:border-term-ink-dim hover:bg-white/[.03]
          "
        >
          ×
        </button>
      </div>
    </header>
  );
}
