import { useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { useTechStackSelection } from '../hooks/useTechStackSelection';
import { useAllTechStacks, useMyTechStacks, useUpdateMyTechStacks } from '../hooks/useTechStackQueries';
import { TechStackPreview } from './TechStackPreview';
import { TechStackPicker } from './TechStackPicker';
import { TechStackPickerSkeleton } from './TechStackPickerSkeleton';
import { useInputLockStore } from '../../../stores/inputLockStore';

interface TechStackOnboardingModalProps {
  username: string;
  minSelectCount?: number;
  onClose: () => void;
  skipInputLock?: boolean;
  mode?: 'onboarding' | 'edit';
  disableBackdropBlur?: boolean;
}

export function TechStackOnboardingModal({
  username,
  minSelectCount = 0,
  onClose,
  skipInputLock = false,
  mode = 'onboarding',
  disableBackdropBlur = false,
}: TechStackOnboardingModalProps) {
  const allQuery = useAllTechStacks();
  const myQuery = useMyTechStacks();
  const mutation = useUpdateMyTechStacks();

  const { selected, toggle, size, setInitial } = useTechStackSelection();

  useEffect(() => {
    if (!skipInputLock) {
      useInputLockStore.getState().lock();
      return () => useInputLockStore.getState().unlock();
    }
  }, [skipInputLock]);

  useEffect(() => {
    if (myQuery.data) {
      setInitial(myQuery.data.map((s) => s.techStackUuid));
    }
  }, [myQuery.data, setInitial]);

  useEffect(() => {
    if (allQuery.isError) {
      toast.error('기술 스택 목록을 불러오지 못했습니다.');
    }
    if (myQuery.isError) {
      toast.error('내 기술 스택을 불러오지 못했습니다.');
    }
  }, [allQuery.isError, myQuery.isError]);

  const stacks = allQuery.data ?? [];

  const selectedStacks = useMemo(() => stacks.filter((s) => selected.has(s.techStackUuid)), [stacks, selected]);

  const isPending = allQuery.isPending || myQuery.isPending;

  const handleSubmit = () => {
    mutation.mutate(Array.from(selected), {
      onSuccess: () => {
        onClose();
      },
      onError: () => {
        toast.error('기술 스택 저장에 실패했습니다.');
      },
    });
  };

  const isEditMode = mode === 'edit';

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center pointer-events-auto transition-all ${
        disableBackdropBlur ? 'bg-black/85' : 'bg-black/40 backdrop-blur-sm'
      }`}
    >
      <div
        className={`w-full max-w-[620px] border border-border-purple rounded-[10px] p-5 shadow-[0_0_0_1px_rgba(127,119,221,0.06),0_24px_60px_-20px_rgb(0_0_0/0.7),0_0_80px_-30px_rgba(127,119,221,0.45)] relative animate-[modal-pop_180ms_cubic-bezier(0.34,1.56,0.64,1)_forwards] ${
          disableBackdropBlur ? 'bg-[#0a0e1e]' : 'bg-bg-modal backdrop-blur-[14px]'
        }`}
        role="dialog"
        aria-label="GitHubble onboarding — select tech stack"
      >
        <div className="absolute w-[14px] h-[14px] border-accent-purple opacity-55 pointer-events-none -top-[1px] -left-[1px] border-t border-l rounded-tl-[10px]" />
        <div className="absolute w-[14px] h-[14px] border-accent-purple opacity-55 pointer-events-none -bottom-[1px] -right-[1px] border-b border-r rounded-br-[10px]" />

        <div className="flex items-center justify-between pb-3 border-b border-dashed border-[rgba(127,119,221,0.30)]">
          <div className="font-mono text-accent-purple text-[12px] tracking-[0.08em] uppercase font-medium">
            {isEditMode ? '// edit tech stack' : '// initialize profile'}
          </div>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-white transition-colors cursor-pointer text-[16px] leading-none mb-[2px]"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {isEditMode ? (
          <div className="mt-4">
            <div className="font-mono text-[14px] text-accent-green leading-none">
              ~/profile/techstack $
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <h1 className="m-0 text-[22px] font-medium text-text-primary tracking-[-0.01em]">
              welcome,{' '}
              <span className="font-mono text-accent-green font-medium drop-shadow-[0_0_18px_rgba(93,202,165,0.35)]">
                {username}
              </span>
            </h1>
            <p className="mt-[6px] mb-0 text-text-secondary text-[13px] leading-[1.5]">
              사용 중인 기술 스택을 선택해주세요. 프로필에 표시됩니다.
            </p>
          </div>
        )}

        <TechStackPreview username={username} selectedStacks={selectedStacks} disabled={true} />

        <div className="flex items-baseline justify-between mt-[18px] mb-2">
          <div className="font-mono text-[11px] tracking-[0.12em] text-text-soft uppercase before:content-['▸_'] before:text-accent-purple">
            SELECT STACKS
          </div>
        </div>

        {isPending ? (
          <TechStackPickerSkeleton />
        ) : (
          <TechStackPicker stacks={stacks} selectedIds={selected} onToggle={toggle} />
        )}

        <div className="mt-[14px] pt-[14px] border-t border-dashed border-[rgba(127,119,221,0.30)] flex items-center justify-between gap-3">
          <div className="font-mono text-[11px] text-text-secondary">
            {isEditMode ? '변경사항은 즉시 반영됩니다' : '나중에 편집 가능'}
          </div>
          <button
            className="font-mono text-[12px] font-medium tracking-[0.08em] px-[14px] py-2 bg-accent-green-deep text-[#04130d] border border-accent-green rounded-[5px] cursor-pointer inline-flex items-center gap-2 transition-all duration-120 shadow-[0_0_0_0_rgba(93,202,165,0)] hover:not-disabled:bg-accent-green hover:not-disabled:shadow-[0_0_24px_-4px_rgba(93,202,165,0.6)] hover:not-disabled:-translate-y-[1px] disabled:bg-[rgba(29,158,117,0.18)] disabled:border-[rgba(93,202,165,0.25)] disabled:text-[rgba(216,220,239,0.4)] disabled:cursor-not-allowed group"
            disabled={size < minSelectCount || mutation.isPending}
            onClick={handleSubmit}
          >
            {mutation.isPending ? 'SAVING...' : isEditMode ? 'SAVE' : 'CREATE PROFILE'}
            {!mutation.isPending && (
              <span className="transition-transform duration-150 group-hover:not-disabled:translate-x-[3px]">▶</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
