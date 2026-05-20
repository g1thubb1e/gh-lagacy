import { Minus, X } from 'lucide-react';
import { DevUnitAvatar } from './DevUnitAvatar';

interface Props {
  onMinimize: () => void;
  onClose: () => void;
  thinking: boolean;
}

export function AiPanelHeader({ onMinimize, onClose, thinking }: Props) {
  return (
    <header className="flex items-center gap-3 px-4 py-3.5 border-b border-term-line bg-black/[.18]">
      <DevUnitAvatar size={36} thinking={thinking} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5 font-mono text-[11.5px] text-term-ink-dim tracking-[.12em] uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-term-prompt shrink-0" />
          <span className="text-term-ink">DEV-UNIT</span>
          <span>online</span>
          <span>·</span>
          <span>v0.4</span>
        </div>
        <div className="flex items-baseline gap-1.5 font-mono text-[17px] font-semibold text-term-ink">
          <span className="text-term-prompt">{'>'}</span>
          <span>궁금한게 있으신가요?</span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMinimize}
          aria-label="패널 최소화"
          title="최소화"
          className="
            w-7 h-7 flex items-center justify-center rounded border border-term-line
            bg-black/20 text-term-ink-dim cursor-pointer transition-all
            hover:bg-white/10 hover:text-white hover:border-white/20
          "
        >
          <Minus size={14} />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="패널 닫기"
          title="닫기"
          className="
            w-7 h-7 flex items-center justify-center rounded border border-term-line
            bg-black/20 text-term-ink-dim cursor-pointer transition-all
            hover:bg-white/10 hover:text-white hover:border-white/20
          "
        >
          <X size={14} />
        </button>
      </div>
    </header>
  );
}
