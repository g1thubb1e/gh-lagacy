// src/features/profile/stores/telescopeInteractionStore.ts
import { create } from 'zustand';

type Mode = 'idle' | 'inZone' | 'transitioning';

interface TelescopeInteractionState {
  mode: Mode;
  enterZone: () => void;
  exitZone: () => void;
  startTransition: () => void;
  cancelTransition: () => void;
}

/**
 * 망원경 인터랙션 상태 머신.
 *
 *   idle ── 캐릭터가 망원경 트리거 존 밖
 *   inZone ── 존 내부, Press E 라벨 표시
 *   transitioning ── E 눌러 우주 씬으로 전환 중 (페이드 진행 → navigate)
 *
 * StarInteraction과 동일 패턴이며 별도 store로 분리해서
 * 다른 인터랙션과 상태 충돌 없이 동작합니다.
 */
export const useTelescopeInteractionStore = create<TelescopeInteractionState>((set) => ({
  mode: 'idle',
  enterZone: () => set((s) => (s.mode === 'transitioning' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'transitioning' ? s : { mode: 'idle' })),
  startTransition: () => set({ mode: 'transitioning' }),
  cancelTransition: () => set({ mode: 'idle' }),
}));
