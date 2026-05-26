import type { Stack } from '../types/techStackTypes';
import { getChipColors } from '../utils/color';

interface StackChipProps {
  stack: Stack;
  selected: boolean;
  onClick: () => void;
}

export function StackChip({ stack, selected, onClick }: StackChipProps) {
  const { fg, border, bg } = getChipColors(stack.color);

  const style = selected
    ? { color: fg, borderColor: border, background: bg }
    : {};

  return (
    <button
      role="option"
      aria-selected={selected}
      className={`inline-flex items-center gap-[7px] font-mono text-[11px] px-[9px] py-[5px] rounded border border-border-purple-soft bg-[rgba(127,119,221,0.06)] text-[#b8bcd0] cursor-pointer select-none transition-all duration-120 text-left leading-tight overflow-hidden text-ellipsis whitespace-nowrap hover:border-border-purple-strong hover:text-text-soft hover:bg-[rgba(127,119,221,0.10)] ${selected ? 'hover:-translate-y-[1px]' : ''}`}
      style={style}
      onClick={onClick}
      title={stack.name}
    >
      <img
        src={stack.iconUrl}
        alt={stack.name}
        className="shrink-0 w-[16px] h-[16px] object-contain"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
        }}
      />
      <span>{stack.name}</span>
    </button>
  );
}
