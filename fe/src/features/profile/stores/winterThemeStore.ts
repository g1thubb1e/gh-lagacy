import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WinterThemeState {
  isWinter: boolean;
  toggleWinter: () => void;
  setWinter: (value: boolean) => void;
}

export const useWinterThemeStore = create<WinterThemeState>()(
  persist(
    (set) => ({
      isWinter: false,
      toggleWinter: () => set((state) => ({ isWinter: !state.isWinter })),
      setWinter: (value) => set({ isWinter: value }),
    }),
    {
      name: 'githubble-winter-theme',
    }
  )
);
