// src/features/profile/stores/starInteractionStore.ts

import { create } from 'zustand';

type Mode = 'idle' | 'inZone' | 'closeup';

interface StarInteractionState {
  mode: Mode;
  enterZone: () => void;
  exitZone: () => void;
  enterCloseup: () => void;
  exitCloseup: () => void;
}

export const useStarInteractionStore = create<StarInteractionState>((set) => ({
  mode: 'idle',
  enterZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'idle' })),
  enterCloseup: () => set({ mode: 'closeup' }),
  exitCloseup: () => set({ mode: 'idle' }),
}));
