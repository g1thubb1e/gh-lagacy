import { create } from 'zustand';

interface InputLockState {
  locked: boolean;
  lock: () => void;
  unlock: () => void;
}

export const useInputLockStore = create<InputLockState>((set) => ({
  locked: false,
  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false }),
}));
