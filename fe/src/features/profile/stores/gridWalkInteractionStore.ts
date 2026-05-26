import { create } from 'zustand';

type WalkMode = 'idle' | 'transitioning' | 'walking';

interface GridWalkInteractionState {
  mode: WalkMode;
  enterWalk: () => void;
  exitWalk: () => void;
  setTransitioning: () => void;
}

export const useGridWalkInteractionStore = create<GridWalkInteractionState>((set) => ({
  mode: 'idle',
  enterWalk: () => set({ mode: 'walking' }),
  exitWalk: () => set({ mode: 'idle' }),
  setTransitioning: () => set({ mode: 'transitioning' }),
}));
