// src/features/profile/components/observeDesk/TelescopeTransition.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';

const FADE_BLACK_MS = 1400; // focusing + zooming 동안 점진적으로
const HOLD_MS = 200;        // 완전 검은 화면 잠깐 유지

export default function TelescopeTransition() {
  const phase = useTelescopeInteractionStore((s) => s.transitionPhase);
  const cancel = useTelescopeInteractionStore((s) => s.cancelTransition);
  const navigate = useNavigate();
  const [vignette, setVignette] = useState(0); // 0~1

  // focusing/zooming 동안 비네트 강도 0 → 1
  useEffect(() => {
    if (phase === 'focusing') {
      const raf = requestAnimationFrame(() => setVignette(0.6));
      return () => cancelAnimationFrame(raf);
    }
    if (phase === 'zooming') {
      setVignette(1);
    }
    if (phase === 'circleExpand') {
      // 줌인 완료 → 잠깐 검은 화면 유지 후 navigate
      const t = window.setTimeout(() => {
        try {
          sessionStorage.setItem('telescope-transition', '1');
        } catch { }
        navigate('/explorer');
        cancel();
      }, HOLD_MS);
      return () => window.clearTimeout(t);
    }
    if (phase === 'none') {
      setVignette(0);
    }
  }, [phase, navigate, cancel]);

  if (phase === 'none') return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[100]"
      aria-hidden
      style={{
        // 가운데는 투명 → 가장자리는 검정. vignette 강도에 따라 안쪽 반경이 좁아짐
        background: `radial-gradient(circle at center, transparent ${(1 - vignette) * 50
          }%, rgba(0,0,0,${vignette}) 100%)`,
        transition: `background ${FADE_BLACK_MS}ms ease-in-out`,
      }}
    />
  );
}