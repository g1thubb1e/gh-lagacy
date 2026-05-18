import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'closeup';

interface RepoListInteractionState {
  mode: Mode;
  repoListWorldPosition: THREE.Vector3 | null;
  isCloseupReady: boolean;
  enterZone: () => void;
  exitZone: () => void;
  enterCloseup: () => void;
  exitCloseup: () => void;
  setRepoListWorldPosition: (pos: THREE.Vector3) => void;
  setCloseupReady: (ready: boolean) => void;
}

export const useRepoListInteractionStore = create<RepoListInteractionState>((set) => ({
  mode: 'idle',
  repoListWorldPosition: null,
  isCloseupReady: false,
  enterZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'closeup' ? s : { mode: 'idle' })),
  enterCloseup: () => set({ mode: 'closeup' }),
  exitCloseup: () => set({ mode: 'inZone', isCloseupReady: false }),
  setRepoListWorldPosition: (pos) => set({ repoListWorldPosition: pos.clone() }),
  setCloseupReady: (ready) => set({ isCloseupReady: ready }),
}));
