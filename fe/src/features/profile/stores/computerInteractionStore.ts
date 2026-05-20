// src/features/profile/stores/computerInteractionStore.ts
import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'closeup';

interface ComputerInteractionState {
  mode: Mode;
  computerWorldPosition: THREE.Vector3 | null;
  isCloseupReady: boolean;
  enterZone: () => void;
  exitZone: () => void;
  enterCloseup: () => void;
  exitCloseup: () => void;
  setComputerWorldPosition: (pos: THREE.Vector3) => void;
  setCloseupReady: (ready: boolean) => void;
}

export const useComputerInteractionStore = create<ComputerInteractionState>((set) => ({
  mode: 'idle',
  computerWorldPosition: null,
  isCloseupReady: false,
  enterZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'idle' })),
  enterCloseup: () => set({ mode: 'closeup' }),
  exitCloseup: () => set({ mode: 'inZone', isCloseupReady: false }),
  setComputerWorldPosition: (pos) => set({ computerWorldPosition: pos.clone() }),
  setCloseupReady: (ready) => set({ isCloseupReady: ready }),
}));
