// src/features/profile/components/computer/ComputerCloseupScreen.tsx
import { useEffect } from 'react';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';

export default function ComputerCloseupScreen() {
  const mode = useComputerInteractionStore((s) => s.mode);
  const exitCloseup = useComputerInteractionStore((s) => s.exitCloseup);
  const isReady = useComputerInteractionStore((s) => s.isCloseupReady);

  // closeup 상태 진입 시 키보드 인풋 잠금 (움직임 등 방지)
  useEffect(() => {
    if (mode === 'closeup') {
      useInputLockStore.getState().lock();
      return () => {
        useInputLockStore.getState().unlock();
      };
    }
  }, [mode]);

  if (mode !== 'closeup' || !isReady) return null;

  return (
    <div> test </div>
    // <div
    //   style={{
    //     position: 'fixed',
    //     inset: 0,
    //     zIndex: 200,
    //     backgroundColor: 'rgba(5, 8, 20, 0.95)',
    //     display: 'flex',
    //     flexDirection: 'column',
    //     alignItems: 'center',
    //     justifyContent: 'center',
    //     color: '#00ffff', // cyan-neon
    //     fontFamily: 'monospace',
    //     textAlign: 'center',
    //     padding: '20px',
    //   }}
    // >
    //   <div
    //     style={{
    //       border: '2px solid rgba(0, 255, 255, 0.4)',
    //       boxShadow: '0 0 20px rgba(0, 255, 255, 0.2), inset 0 0 20px rgba(0, 255, 255, 0.1)',
    //       padding: '40px 60px',
    //       backgroundColor: '#0a0e1f',
    //       position: 'relative',
    //     }}
    //   >
    //     {/* 닫기 버튼 */}
    //     <button
    //       type="button"
    //       onClick={exitCloseup}
    //       style={{
    //         position: 'absolute',
    //         top: '15px',
    //         right: '15px',
    //         background: 'none',
    //         border: 'none',
    //         color: '#00ffff',
    //         fontSize: '24px',
    //         cursor: 'pointer',
    //         opacity: 0.7,
    //         transition: 'opacity 0.2s',
    //       }}
    //       onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
    //       onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.7')}
    //       aria-label="close"
    //     >
    //       ×
    //     </button>

    //     <h1
    //       style={{
    //         fontSize: '28px',
    //         margin: '0 0 20px 0',
    //         letterSpacing: '0.1em',
    //         textShadow: '0 0 10px rgba(0, 255, 255, 0.5)',
    //       }}
    //     >
    //       COMPUTER SCREEN
    //     </h1>

    //     <p
    //       style={{
    //         fontSize: '14px',
    //         color: 'rgba(216, 220, 239, 0.7)',
    //         marginBottom: '30px',
    //       }}
    //     >
    //       {`// Phase 1 Placeholder. Details will be implemented in Phase 2.`}
    //     </p>

    //     <button
    //       type="button"
    //       onClick={exitCloseup}
    //       style={{
    //         background: 'transparent',
    //         border: '2px solid #00ffff',
    //         color: '#00ffff',
    //         padding: '10px 24px',
    //         fontSize: '12px',
    //         fontFamily: 'monospace',
    //         letterSpacing: '0.1em',
    //         cursor: 'pointer',
    //         transition: 'all 0.2s',
    //       }}
    //       onMouseEnter={(e) => {
    //         e.currentTarget.style.backgroundColor = '#00ffff';
    //         e.currentTarget.style.color = '#050814';
    //       }}
    //       onMouseLeave={(e) => {
    //         e.currentTarget.style.backgroundColor = 'transparent';
    //         e.currentTarget.style.color = '#00ffff';
    //       }}
    //     >
    //       {'>'} DISCONNECT
    //     </button>
    //   </div>
    // </div>
  );
}
