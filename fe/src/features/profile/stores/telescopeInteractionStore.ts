// src/features/profile/stores/telescopeInteractionStore.ts
import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'confirming' | 'transitioning';
type TransitionPhase = 'none' | 'focusing' | 'zooming' | 'circleExpand';

interface TelescopeInteractionState {
  mode: Mode;
  transitionPhase: TransitionPhase;
  orreryWorldPos: THREE.Vector3 | null;
  enterZone: () => void;
  exitZone: () => void;
  requestConfirm: () => void;
  cancelConfirm: () => void;
  startTransition: () => void;
  setTransitionPhase: (phase: TransitionPhase) => void;
  setOrreryWorldPos: (pos: THREE.Vector3) => void;
  cancelTransition: () => void;
}

export const useTelescopeInteractionStore = create<TelescopeInteractionState>((set) => ({
  mode: 'idle',
  transitionPhase: 'none',
  orreryWorldPos: null,
  enterZone: () => set((s) => (s.mode === 'transitioning' || s.mode === 'confirming' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'transitioning' || s.mode === 'confirming' ? s : { mode: 'idle' })),
  requestConfirm: () => set((s) => (s.mode === 'inZone' ? { mode: 'confirming' } : s)),
  cancelConfirm: () => set((s) => (s.mode === 'confirming' ? { mode: 'inZone' } : s)),
  startTransition: () => set({ mode: 'transitioning', transitionPhase: 'focusing' }),
  setTransitionPhase: (phase) => set({ transitionPhase: phase }),
  setOrreryWorldPos: (pos) => set({ orreryWorldPos: pos.clone() }),
  cancelTransition: () => set({ mode: 'idle', transitionPhase: 'none' }),
}));