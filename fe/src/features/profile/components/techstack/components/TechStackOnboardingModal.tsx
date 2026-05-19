import { useMemo } from 'react';
import type { Stack } from '../types/techStackTypes';
import { useTechStackSelection } from '../hooks/useTechStackSelection';
import { TechStackPreview } from './TechStackPreview';
import { TechStackPicker } from './TechStackPicker';

interface TechStackOnboardingModalProps {
  stacks: Stack[];
  username: string;
  initialSelected?: string[];
  minSelectCount?: number;
  onSubmit: (selectedIds: string[]) => void;
  onClose?: () => void;
}

export function TechStackOnboardingModal({
  stacks,
  username,
  initialSelected = [],
  minSelectCount = 1,
  onSubmit,
  onClose,
}: TechStackOnboardingModalProps) {
  const { selected, toggle, size } = useTechStackSelection(initialSelected);

  const selectedStacks = useMemo(
    () => stacks.filter(s => selected.has(s.id)),
    [stacks, selected]
  );

  return (
    <div className="w-full max-w-[620px] bg-bg-modal backdrop-blur-[14px] border border-border-purple rounded-[10px] p-5 shadow-[0_0_0_1px_rgba(127,119,221,0.06),0_24px_60px_-20px_rgb(0_0_0/0.7),0_0_80px_-30px_rgba(127,119,221,0.45)] relative" role="dialog" aria-label="GitHubble onboarding — select tech stack">
      {/* corner brackets */}
      <div className="absolute w-[14px] h-[14px] border-accent-purple opacity-55 pointer-events-none -top-[1px] -left-[1px] border-t border-l rounded-tl-[10px]" />
      <div className="absolute w-[14px] h-[14px] border-accent-purple opacity-55 pointer-events-none -bottom-[1px] -right-[1px] border-b border-r rounded-br-[10px]" />

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-dashed border-[rgba(127,119,221,0.30)]">
        <div className="font-mono text-accent-purple text-[12px] tracking-[0.08em] uppercase font-medium">
          {"// initialize profile"}
        </div>
        <div className="font-mono text-accent-green text-[11px] tracking-[0.08em] inline-flex items-center gap-2">
          <span className="w-[6px] h-[6px] rounded-full bg-accent-green shadow-[0_0_8px_var(--color-accent-green)]" />
          STEP 1 / 2
        </div>
      </div>

      {/* Greeting */}
      <div className="mt-4">
        <h1 className="m-0 text-[22px] font-medium text-text-primary tracking-[-0.01em]">
          welcome, <span className="font-mono text-accent-green font-medium drop-shadow-[0_0_18px_rgba(93,202,165,0.35)]">{username}</span>
        </h1>
        <p className="mt-[6px] mb-0 text-text-secondary text-[13px] leading-[1.5]">
          사용 중인 기술 스택을 선택해주세요. 프로필에 표시됩니다.
        </p>
      </div>

      {/* README preview */}
      <TechStackPreview username={username} selectedStacks={selectedStacks} disabled={true} />

      {/* Section label */}
      <div className="flex items-baseline justify-between mt-[18px] mb-2">
        <div className="font-mono text-[11px] tracking-[0.12em] text-text-soft uppercase before:content-['▸_'] before:text-accent-purple">
          SELECT STACKS
        </div>
        <div className="font-mono text-[10px] text-text-secondary tracking-[0.05em]">
          최소 {minSelectCount}개 이상
        </div>
      </div>

      {/* Picker */}
      <TechStackPicker stacks={stacks} selectedIds={selected} onToggle={toggle} />

      {/* Footer */}
      <div className="mt-[14px] pt-[14px] border-t border-dashed border-[rgba(127,119,221,0.30)] flex items-center justify-between gap-3">
        <div className="font-mono text-[11px] text-text-secondary">
          selected: <span className="text-accent-green font-medium">{size}</span> · 나중에 편집 가능
        </div>
        <button
          className="font-mono text-[12px] font-medium tracking-[0.08em] px-[14px] py-2 bg-accent-green-deep text-[#04130d] border border-accent-green rounded-[5px] cursor-pointer inline-flex items-center gap-2 transition-all duration-120 shadow-[0_0_0_0_rgba(93,202,165,0)] hover:not-disabled:bg-accent-green hover:not-disabled:shadow-[0_0_24px_-4px_rgba(93,202,165,0.6)] hover:not-disabled:-translate-y-[1px] disabled:bg-[rgba(29,158,117,0.18)] disabled:border-[rgba(93,202,165,0.25)] disabled:text-[rgba(216,220,239,0.4)] disabled:cursor-not-allowed group"
          disabled={size < minSelectCount}
          onClick={() => onSubmit(Array.from(selected))}
        >
          CREATE PROFILE
          <span className="transition-transform duration-150 group-hover:not-disabled:translate-x-[3px]">▶</span>
        </button>
      </div>
    </div>
  );
}
