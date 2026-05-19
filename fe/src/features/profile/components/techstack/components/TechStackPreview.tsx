import type { Stack } from '../types/techStackTypes';
import { getChipColors } from '../utils/color';

interface TechStackPreviewProps {
  username: string;
  selectedStacks: Stack[];
  disabled?: boolean;
}

export function TechStackPreview({ username, selectedStacks, disabled = true }: TechStackPreviewProps) {
  return (
    <div
      className={`mt-4 bg-bg-readme border border-border-purple-soft rounded-md px-[14px] py-[12px] relative overflow-hidden ${disabled ? 'opacity-78 pointer-events-none' : ''}`}
      aria-hidden={disabled}
    >
      <div className="flex items-center justify-between font-mono text-[11px] text-text-secondary pb-[10px] border-b border-dashed border-[rgba(127,119,221,0.30)]">
        <span className="inline-flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-accent-purple shadow-[0_0_6px_var(--color-accent-purple)]" />
          README.md (preview)
        </span>
        <span className="text-accent-green tracking-[0.1em]">● CONNECTED</span>
      </div>

      <div className="font-mono text-[12px] text-accent-purple mt-3">
        <span className="text-text-secondary">~/{username} $ </span>
        cat README.md
        <span className="inline-block w-[7px] h-[12px] bg-accent-purple align-[-2px] ml-1 animate-[blink_1.1s_steps(2)_infinite]" />
      </div>

      <h2 className="font-mono text-[13px] my-[10px] mb-2 text-text-soft font-medium">
        <span className="text-accent-pink">##</span> Tech Stack
      </h2>

      <div className="flex flex-wrap gap-[6px] min-h-[26px]">
        {selectedStacks.length === 0 ? (
          <span className="font-mono text-[11px] text-text-muted italic">// no stacks yet — pick some below</span>
        ) : (
          selectedStacks.map((s) => {
            const { fg, border } = getChipColors(s.color);
            return (
              <span
                key={s.techStackUuid}
                className="font-mono text-[11px] px-2 py-[2px] rounded-[3px] border leading-[1.45] whitespace-nowrap inline-flex items-center gap-[5px]"
                style={{ color: fg, borderColor: border }}
              >
                <img
                  src={s.iconUrl}
                  alt=""
                  className="w-3 h-3 object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
                {s.name}
              </span>
            );
          })
        )}
      </div>

      <div className="font-mono text-[11px] text-text-muted mt-[10px]">
        {'// '}
        {selectedStacks.length} selected · 실시간 미리보기
      </div>
    </div>
  );
}
