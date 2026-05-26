// src/features/profile/stores/telescopeInteractionStore.ts
import { create } from 'zustand';
import * as THREE from 'three';

type Mode = 'idle' | 'inZone' | 'confirming' | 'transitioning';
type TransitionPhase = 'none' | 'focusing' | 'zooming' | 'circleExpand';

interface TelescopeInteractionState {
  mode: Mode;
  transitionPhase: TransitionPhase;
  orreryRef: THREE.Object3D | null;  // ← 변경
  enterZone: () => void;
  exitZone: () => void;
  requestConfirm: () => void;
  cancelConfirm: () => void;
  startTransition: () => void;
  setTransitionPhase: (phase: TransitionPhase) => void;
  setOrreryRef: (ref: THREE.Object3D | null) => void;  // ← 변경
  cancelTransition: () => void;
}

export const useTelescopeInteractionStore = create<TelescopeInteractionState>((set) => ({
  mode: 'idle',
  transitionPhase: 'none',
  orreryRef: null,
  enterZone: () => set((s) => (s.mode === 'transitioning' || s.mode === 'confirming' ? s : { mode: 'inZone' })),
  exitZone: () => set((s) => (s.mode === 'transitioning' || s.mode === 'confirming' ? s : { mode: 'idle' })),
  requestConfirm: () => set((s) => (s.mode === 'inZone' ? { mode: 'confirming' } : s)),
  cancelConfirm: () => set((s) => (s.mode === 'confirming' ? { mode: 'inZone' } : s)),
  startTransition: () => set({ mode: 'transitioning', transitionPhase: 'focusing' }),
  setTransitionPhase: (phase) => set({ transitionPhase: phase }),
  setOrreryRef: (ref) => set({ orreryRef: ref }),
  cancelTransition: () => set({ mode: 'idle', transitionPhase: 'none' }),
}));