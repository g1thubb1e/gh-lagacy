// src/features/profile/components/observe-desk/TelescopeTransition.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';

const TRANSITION_MS = 1200;

/**
 * 망원경 진입 전환 오버레이.
 *
 * mode === 'transitioning' 되면 화면을 어둡게 페이드한 뒤 /explorer로 라우팅.
 * R3F Canvas 바깥(DOM)에서 동작해야 하므로 ProfilePage 최상단 div 내부에 마운트합니다.
 *
 * TODO: 추후 오러리 회전 + 별 스파클 등 화려한 전환 효과로 교체.
 */
export default function TelescopeTransition() {
  const mode = useTelescopeInteractionStore((s) => s.mode);
  const cancel = useTelescopeInteractionStore((s) => s.cancelTransition);
  const navigate = useNavigate();
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (mode !== 'transitioning') {
      setOpacity(0);
      return;
    }

    // 다음 프레임에 opacity 1 — CSS transition 트리거
    const raf = requestAnimationFrame(() => setOpacity(1));

    const t = window.setTimeout(() => {
      navigate('/explorer');
      // navigate 직후 mode 초기화 — ProfilePage 언마운트 시 상태가 남지 않도록
      cancel();
    }, TRANSITION_MS);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [mode, navigate, cancel]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[100]"
      style={{
        opacity,
        background: 'radial-gradient(circle at center, #1a0a3a 0%, #000010 70%, #000000 100%)',
        transition: `opacity ${TRANSITION_MS}ms ease-in-out`,
      }}
      aria-hidden
    />
  );
}
