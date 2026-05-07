// src/features/profile/stores/starInteractionStore.ts
import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'closeup';

interface StarInteractionState {
  mode: Mode;
  starWorldPosition: THREE.Vector3 | null; // ✅ 추가
  isCloseupReady: boolean;
  enterZone: () => void;
  exitZone: () => void;
  enterCloseup: () => void;
  exitCloseup: () => void;
  setStarWorldPosition: (pos: THREE.Vector3) => void; // ✅ 추가
  setCloseupReady: (ready: boolean) => void;
}

export const useStarInteractionStore = create<StarInteractionState>((set) => ({
  mode: 'idle',
  starWorldPosition: null,
  isCloseupReady: false,
  enterZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'idle' })),
  enterCloseup: () => set({ mode: 'closeup' }),
  exitCloseup: () => set({ mode: 'inZone', isCloseupReady: false }),
  setStarWorldPosition: (pos) => set({ starWorldPosition: pos.clone() }),
  setCloseupReady: (ready) => set({ isCloseupReady: ready }),
}));
