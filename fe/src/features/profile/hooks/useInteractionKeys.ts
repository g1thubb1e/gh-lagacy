import { useEffect } from 'react';
import { useStarInteractionStore } from '../stores/starInteractionStore';
import { useTelescopeInteractionStore } from '../stores/telescopeInteractionStore';
import { useRepoListInteractionStore } from '../stores/repoListInteractionStore';
import { useComputerInteractionStore } from '../stores/computerInteractionStore';
import { useKioskInteractionStore } from '../stores/kioskInteractionStore';
import { useInputLockStore } from '../stores/inputLockStore';
// 추후: import { useProjectBoxStore } from '../stores/projectBoxStore';

export function useInteractionKeys() {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      // === Kiosk Escape ===
      const kiosk = useKioskInteractionStore.getState();
      if (e.key === 'Escape' && kiosk.mode === 'closeup') {
        kiosk.exitCloseup();
        return;
      }
      if (key === 'e' && kiosk.mode === 'closeup') {
        kiosk.exitCloseup();
        return;
      }

      // === Computer Escape ===
      const computer = useComputerInteractionStore.getState();
      if (e.key === 'Escape' && computer.mode === 'closeup') {
        computer.exitCloseup();
        return;
      }
      if (key === 'e' && computer.mode === 'closeup') {
        computer.exitCloseup();
        return;
      }

      if (useInputLockStore.getState().locked) return;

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
        return;
      }
      if (e.key === 'Escape' && star.mode === 'closeup') {
        star.exitCloseup();
        return;
      }
      if (key === 'e' && star.mode === 'closeup') {
        star.exitCloseup();
        return;
      }

      // === Computer ===
      if (key === 'e' && computer.mode === 'inZone') {
        computer.enterCloseup();
        return;
      }
      if (key === 'e' && computer.mode === 'closeup') {
        computer.exitCloseup();
        return;
      }

      // === Kiosk ===
      if (key === 'e' && kiosk.mode === 'inZone') {
        kiosk.enterCloseup();
        return;
      }
      if (e.key === 'Escape' && kiosk.mode === 'closeup') {
        kiosk.exitCloseup();
        return;
      }
      if (key === 'e' && kiosk.mode === 'closeup') {
        kiosk.exitCloseup();
        return;
      }

      // === RepoList ===
      const repoList = useRepoListInteractionStore.getState();
      if (key === 'e' && repoList.mode === 'inZone') {
        repoList.enterCloseup();
        return;
      }
      if (e.key === 'Escape' && repoList.mode === 'closeup') {
        repoList.exitCloseup();
        return;
      }
      if (key === 'e' && repoList.mode === 'closeup') {
        repoList.exitCloseup();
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
