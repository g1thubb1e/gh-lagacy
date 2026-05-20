import { useEffect } from "react";
import { create } from "zustand";

export type AiPanelMode = 'closed' | 'open' | 'minimized';

interface AiPanelState {
  mode: AiPanelMode;
  prevMode: AiPanelMode;
  hasSession: boolean;
  open: () => void;
  minimize: () => void;
  close: () => void;
  setHasSession: (val: boolean) => void;
}

export const useAiPanelStore = create<AiPanelState>((set) => ({
  mode: 'closed',
  prevMode: 'closed',
  hasSession: false,
  open: () => set((s) => ({ prevMode: s.mode, mode: 'open' })),
  minimize: () => set((s) => ({ prevMode: s.mode, mode: 'minimized' })),
  close: () => set((s) => ({ prevMode: s.mode, mode: 'closed' })),
  setHasSession: (val) => set({ hasSession: val }),
}));

/** AI 채팅 패널의 모드(closed | open | minimized)와 세션 존재 여부를 관리. ESC 글로벌 리스너 포함. */
export function useAiPanel() {
  const { mode, prevMode, hasSession, open, minimize, close, setHasSession } = useAiPanelStore();

  useEffect(() => {
    if (mode !== 'open') return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      minimize();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [mode, minimize]);

  return {
    mode,
    prevMode,
    hasSession,
    isOpen: mode === 'open',
    open,
    minimize,
    close,
    setHasSession,
  };
}
