import { useEffect } from 'react';
import { KeyHints } from '../character';

interface CameraCardProps {
  viewMode: 'overhead' | 'shoulder';
  onToggle: () => void;
}

const PIXEL = "'Galmuri9', monospace";
const PIXEL_LG = "'Galmuri11', monospace";

export default function CameraCard({ viewMode, onToggle }: CameraCardProps) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'KeyV') onToggle();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onToggle]);

  return (
    <div
      style={{
        width: '240px',
        padding: '3px',
        background: '#1a2744',
        position: 'relative',
        boxShadow: '0 0 0 2px #0a0e1f, 0 0 0 3px #ffd700, 0 0 0 5px #0a0e1f, 0 0 16px rgba(255, 215, 0, 0.2)',
      }}
    >
      {/* 상단 광택 라인 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%)',
        }}
      />

      {/* 내부 */}
      <div style={{ padding: '6px 8px' }}>
        {/* 헤더 */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '5px',
          }}
        >
          <span
            style={{
              fontFamily: PIXEL,
              fontSize: '9px',
              color: '#ffd700',
              letterSpacing: '0.12em',
              textShadow: '1px 1px 0 #0a0e1f',
            }}
          >
            ▶ CAMERA
          </span>
        </div>

        {/* 세그먼트 토글 */}
        <div
          style={{
            display: 'flex',
            gap: '3px',
            padding: '3px',
            background: '#0a0e1f',
            border: '1px solid #1a2744',
          }}
        >
          {(
            [
              { label: '전체', mode: 'overhead' as const },
              { label: '추적', mode: 'shoulder' as const },
            ] as const
          ).map(({ label, mode }) => {
            const active = viewMode === mode;
            return (
              <button
                key={mode}
                onClick={() => {
                  if (!active) onToggle();
                }}
                style={{
                  flex: 1,
                  padding: '4px 0',
                  textAlign: 'center',
                  border: '1px solid #0a0e1f',
                  cursor: active ? 'default' : 'pointer',
                  fontFamily: PIXEL_LG,
                  fontWeight: 700,
                  fontSize: '9px',
                  background: active ? '#ffd700' : '#2d3a5c',
                  color: active ? '#0a0e1f' : 'rgba(255, 255, 255, 0.5)',
                  outline: 'none',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* KeyHints를 CameraCard 내부에 부착 */}
      <KeyHints />
    </div>
  );
}
