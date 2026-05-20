import { useEffect } from "react";
import { create } from "zustand";

export type AiPanelMode = 'closed' | 'open' | 'minimized';

interface AiPanelState {
  mode: AiPanelMode;
  hasSession: boolean;
  open: () => void;
  minimize: () => void;
  close: () => void;
  setHasSession: (val: boolean) => void;
}

export const useAiPanelStore = create<AiPanelState>((set) => ({
  mode: 'closed',
  hasSession: false,
  open: () => set({ mode: 'open' }),
  minimize: () => set({ mode: 'minimized' }),
  close: () => set({ mode: 'closed' }),
  setHasSession: (val) => set({ hasSession: val }),
}));

/** AI 채팅 패널의 모드(closed | open | minimized)와 세션 존재 여부를 관리. ESC 글로벌 리스너 포함. */
export function useAiPanel() {
  const { mode, hasSession, open, minimize, close, setHasSession } = useAiPanelStore();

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
    hasSession,
    isOpen: mode === 'open',
    open,
    minimize,
    close,
    setHasSession,
  };
}
