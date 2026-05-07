// src/features/profile/stores/starInteractionStore.ts
import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'closeup';

interface StarInteractionState {
  mode: Mode;
  starWorldPosition: THREE.Vector3 | null; // ✅ 추가
  enterZone: () => void;
  exitZone: () => void;
  enterCloseup: () => void;
  exitCloseup: () => void;
  setStarWorldPosition: (pos: THREE.Vector3) => void; // ✅ 추가
}

export const useStarInteractionStore = create<StarInteractionState>((set) => ({
  mode: 'idle',
  starWorldPosition: null,
  enterZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'idle' })),
  enterCloseup: () => set({ mode: 'closeup' }),
  exitCloseup: () => set({ mode: 'inZone' }),
  setStarWorldPosition: (pos) => set({ starWorldPosition: pos.clone() }),
}));
