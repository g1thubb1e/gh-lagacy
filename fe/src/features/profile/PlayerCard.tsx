import type { UserProfile } from './profileMockData';

interface PlayerCardProps {
  user: UserProfile;
  isMoving: boolean;
}

const GAUGE_MAX = 3000;

const PIXEL_FONT = "'Galmuri9', monospace";

export default function PlayerCard({ user, isMoving }: PlayerCardProps) {
  const ratio = Math.min(100, (user.thisYearContributions / GAUGE_MAX) * 100);
  const initials = user.login.slice(0, 2).toUpperCase();

  return (
    <div
      style={{
        width: '368px',
        margin: '6px',
        padding: '3px',
        background: '#1a2744',
        position: 'relative',
        boxShadow:
          '0 0 0 2px #0a0e1f, 0 0 0 4px #00d4ff, 0 0 0 6px #0a0e1f, 0 0 24px rgba(0, 212, 255, 0.3)',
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

      {/* 메인 영역 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: '8px',
          padding: '5px',
        }}
      >
        {/* 아바타 */}
        <div
          style={{
            width: '60px',
            height: '60px',
            flexShrink: 0,
            background: '#2d3a5c',
            border: '2px solid #00d4ff',
            boxShadow: 'inset 0 0 0 1px #0a0e1f, 0 0 10px rgba(0, 212, 255, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.login}
              style={{
                imageRendering: 'pixelated',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <span
              style={{
                fontFamily: PIXEL_FONT,
                fontWeight: 'bold',
                fontSize: '18px',
                color: '#00d4ff',
              }}
            >
              {initials}
            </span>
          )}
        </div>

        {/* 우측 정보 영역 */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: '4px',
          }}
        >
          {/* 이름 + since + 상태 도트 */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
            <span
              style={{
                fontFamily: PIXEL_FONT,
                fontWeight: 'bold',
                fontSize: '16px',
                color: '#ffffff',
                textShadow: '1.5px 1.5px 0 #0a0e1f',
                lineHeight: 1,
              }}
            >
              {user.login}
            </span>
            <span
              style={{
                fontFamily: PIXEL_FONT,
                fontSize: '11px',
                color: 'rgba(0, 212, 255, 0.4)',
              }}
            >
              ·
            </span>
            <span
              style={{
                fontFamily: PIXEL_FONT,
                fontWeight: 'bold',
                fontSize: '12px',
                color: '#00d4ff',
                lineHeight: 1,
              }}
            >
              {user.activeSince}
            </span>
            {/* 상태 도트 */}
            <div
              style={{
                marginLeft: 'auto',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background: isMoving ? '#ffd700' : '#00ff9d',
                boxShadow: isMoving ? '0 0 5px #ffd700' : '0 0 5px #00ff9d',
                animation: isMoving ? 'pulse-soft 1s infinite' : 'none',
              }}
            />
          </div>

          {/* 역할 라벨 */}
          <div
            style={{
              fontFamily: PIXEL_FONT,
              fontSize: '10px',
              color: '#ffd700',
              letterSpacing: '0.06em',
            }}
          >
            {user.bio}
          </div>

          {/* 게이지 영역 */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: '3px',
              }}
            >
              <span
                style={{
                  fontFamily: PIXEL_FONT,
                  fontWeight: 'bold',
                  fontSize: '9px',
                  color: '#ff6b9d',
                  letterSpacing: '0.06em',
                }}
              >
                commits
              </span>
              <span
                style={{
                  fontFamily: PIXEL_FONT,
                  fontWeight: 'bold',
                  fontSize: '11px',
                  color: '#ffffff',
                }}
              >
                {user.thisYearContributions.toLocaleString()}
              </span>
            </div>
            {/* 게이지 바 */}
            <div
              style={{
                height: '9px',
                background: '#0a0e1f',
                border: '1.5px solid #1a2744',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: 'inset 0 1px 0 rgba(0, 0, 0, 0.4)',
              }}
            >
              {/* 채워진 부분 */}
              <div
                style={{
                  width: `${ratio}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ff3366 0%, #ff6b9d 50%, #ff3366 100%)',
                  backgroundSize: '200% 100%',
                  animation: 'gauge-shimmer 2s linear infinite',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.3)',
                }}
              />
              {/* 광택 오버레이 */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '50%',
                  background:
                    'linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, transparent 100%)',
                  pointerEvents: 'none',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
