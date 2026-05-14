// src/features/profile/hooks/useInteractionKeys.ts
import { useEffect } from 'react';
import { useStarInteractionStore } from '../stores/starInteractionStore';
import { useTelescopeInteractionStore } from '../stores/telescopeInteractionStore';
// 추후: import { useProjectBoxStore } from '../stores/projectBoxStore';

export function useInteractionKeys() {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      // === Telescope === (우주 씬 진입 — 우선순위 최상위)
      const tele = useTelescopeInteractionStore.getState();
      if (key === 'e' && tele.mode === 'inZone') {
        tele.requestConfirm();
        return;
      }
      if (e.key === 'Enter' && tele.mode === 'confirming') {
        tele.startTransition();
        return;
      }
      if (e.key === 'Escape' && tele.mode === 'confirming') {
        tele.cancelConfirm();
        return;
      }
      if (e.key === 'e' && tele.mode === 'confirming') {
        tele.cancelConfirm();
        return;
      }

      // === Star ===
      const star = useStarInteractionStore.getState();
      if (key === 'e' && star.mode === 'inZone') {
        star.enterCloseup();
        return; // 다른 핸들러로 안 떨어지게
      }
      if (e.key === 'Escape' && star.mode === 'closeup') {
        star.exitCloseup();
        return;
      }
      if (key === 'e' && star.mode === 'closeup') {
        star.exitCloseup();
        return;
      }
      // === ProjectBox (예시) ===
      // const box = useProjectBoxStore.getState();
      // if (key === 'e' && box.mode === 'inZone') {
      //   box.enterCloseup();
      //   return;
      // }

      // === 다른 인터랙션도 같은 패턴 ===
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
}
