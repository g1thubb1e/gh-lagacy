// src/features/profile/stores/telescopeInteractionStore.ts
import { create } from 'zustand';

type Mode = 'idle' | 'inZone' | 'confirming' | 'transitioning';

interface TelescopeInteractionState {
  mode: Mode;
  enterZone: () => void;
  exitZone: () => void;
  requestConfirm: () => void;
  cancelConfirm: () => void;
  startTransition: () => void;
  cancelTransition: () => void;
}

/**
 * 망원경 인터랙션 상태 머신.
 *
 *   idle ── 캐릭터가 망원경 트리거 존 밖
 *   inZone ── 존 내부, Press E 라벨 표시
 *   confirming ── E 눌러 확인 모달 표시 중
 *   transitioning ── 확인 → 우주 씬으로 전환 중 (페이드 진행 → navigate)
 */
export const useTelescopeInteractionStore = create<TelescopeInteractionState>((set) => ({
  mode: 'idle',
  enterZone: () => set((s) => (s.mode === 'transitioning' || s.mode === 'confirming' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'transitioning' || s.mode === 'confirming' ? s : { mode: 'idle' })),
  requestConfirm: () => set((s) => (s.mode === 'inZone' ? { mode: 'confirming' } : s)),
  cancelConfirm: () => set((s) => (s.mode === 'confirming' ? { mode: 'inZone' } : s)),
  startTransition: () => set({ mode: 'transitioning' }),
  cancelTransition: () => set({ mode: 'idle' }),
}));
