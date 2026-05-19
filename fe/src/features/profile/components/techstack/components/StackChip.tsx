import type { Stack } from '../types/techStackTypes';
import { hexToRgba } from '../utils/color';

interface StackChipProps {
  stack: Stack;
  selected: boolean;
  onClick: () => void;
}

export function StackChip({ stack, selected, onClick }: StackChipProps) {
  const c = stack.color;
  
  const style = selected
    ? {
        color: c.fg,
        borderColor: c.border,
        background: hexToRgba(c.fg, 0.08),
      }
    : {};

  return (
    <button
      role="option"
      aria-selected={selected}
      className={`inline-flex items-center gap-[7px] font-mono text-[11px] px-[9px] py-[5px] rounded border border-border-purple-soft bg-[rgba(127,119,221,0.06)] text-[#b8bcd0] cursor-pointer select-none transition-all duration-120 text-left leading-tight overflow-hidden text-ellipsis whitespace-nowrap hover:border-border-purple-strong hover:text-text-soft hover:bg-[rgba(127,119,221,0.10)] ${selected ? 'hover:-translate-y-[1px]' : ''}`}
      style={style}
      onClick={onClick}
      title={`${stack.name} · ${stack.category}`}
    >
      {!selected && <span className="shrink-0 w-[6px] h-[6px] rounded-full bg-[#6f7290]" />}
      <span>{stack.name}</span>
    </button>
  );
}
