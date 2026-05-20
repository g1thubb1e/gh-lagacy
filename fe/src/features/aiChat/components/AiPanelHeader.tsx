import { DevUnitAvatar } from './DevUnitAvatar';

interface Props {
  onClose: () => void;
  thinking: boolean;
}

export function AiPanelHeader({ onClose, thinking }: Props) {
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
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={onClose}
          aria-label="패널 닫기"
          title="닫기"
          className="
            p-1 bg-transparent
            text-term-ink-dim text-[26px] leading-none
            flex items-center justify-center
            cursor-pointer transition-colors
            hover:text-white
          "
        >
          ×
        </button>
      </div>
    </header>
  );
}
