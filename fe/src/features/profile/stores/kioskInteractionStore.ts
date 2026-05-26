import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'closeup';

interface KioskInteractionState {
  mode: Mode;
  kioskWorldPosition: THREE.Vector3 | null;
  isCloseupReady: boolean;
  enterZone: () => void;
  exitZone: () => void;
  enterCloseup: () => void;
  exitCloseup: () => void;
  setKioskWorldPosition: (pos: THREE.Vector3) => void;
  setCloseupReady: (ready: boolean) => void;
}

export const useKioskInteractionStore = create<KioskInteractionState>((set) => ({
  mode: 'idle',
  kioskWorldPosition: null,
  isCloseupReady: false,
  enterZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'idle' })),
  enterCloseup: () => set({ mode: 'closeup' }),
  exitCloseup: () => set({ mode: 'inZone', isCloseupReady: false }),
  setKioskWorldPosition: (pos) => set({ kioskWorldPosition: pos.clone() }),
  setCloseupReady: (ready) => set({ isCloseupReady: ready }),
}));
