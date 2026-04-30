import type { UserProfile, TechStackItem } from '../../types/profileMockData';

interface ProfileReadmeProps {
  user: UserProfile;
  techStack: TechStackItem[];
  isFirstOpen: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const MONO = "'D2Coding', 'D2Coding ligature', ui-monospace, monospace";
const SANS = "'Pretendard Variable', 'Pretendard', -apple-system, sans-serif";

export default function ProfileReadme({ user, techStack, isFirstOpen }: ProfileReadmeProps) {
  const lineClass = (n: number) => (isFirstOpen ? `term-line-${n}` : '');
  const containerClass = isFirstOpen ? 'terminal-slide-in' : 'terminal-crt-flash';

  return (
    <div
      className={containerClass}
      style={{
        position: 'relative',
        width: '380px',
        background: 'rgba(5, 8, 20, 0.95)',
        border: '1px solid rgba(0, 212, 255, 0.4)',
        padding: '12px 14px',
        boxShadow: '0 4px 16px rgba(0, 212, 255, 0.15)',
        overflow: 'hidden',
      }}
    >
      {/* 스캔라인 오버레이 */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '100%',
          background: 'linear-gradient(180deg, transparent 0%, rgba(0, 212, 255, 0.05) 50%, transparent 100%)',
          pointerEvents: 'none',
          animation: 'scan-line 3s linear infinite',
        }}
      />

      {/* 헤더 */}
      <div
        className={lineClass(1)}
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
          fontFamily: MONO,
          fontSize: '9px',
          letterSpacing: '0.14em',
        }}
      >
        <span style={{ color: 'rgba(0, 212, 255, 0.55)' }}>● README.md</span>
        <span style={{ color: 'rgba(0, 255, 157, 0.7)' }}>CONNECTED</span>
      </div>

      {/* 본문 */}
      <div
        style={{
          fontFamily: MONO,
          fontSize: '11px',
          lineHeight: 1.85,
          color: '#c8d8ff',
        }}
      >
        {/* 라인 1: 명령어 */}
        <div className={lineClass(1)}>
          <span style={{ color: '#00ff9d' }}>~/{user.login}</span>
          <span style={{ color: 'rgba(200, 216, 255, 0.4)' }}> $ </span>
          <span style={{ color: 'rgba(200, 216, 255, 0.7)' }}>cat README.md</span>
        </div>

        {/* 라인 2: ## Profile */}
        <div className={lineClass(2)} style={{ marginTop: '6px' }}>
          <span style={{ color: '#ff6b9d', fontWeight: 500 }}>## </span>
          <span style={{ fontFamily: SANS, color: '#ffffff', fontWeight: 700 }}>Profile</span>
        </div>

        {/* 라인 3: 프로필 내용 */}
        <div className={lineClass(3)}>
          {user.company && (
            <div>
              <span style={{ color: '#00d4ff' }}>- </span>
              <span
                style={{
                  display: 'inline-block',
                  minWidth: '80px',
                  color: 'rgba(90, 122, 170, 0.85)',
                }}
              >
                Company:
              </span>
              <span style={{ fontFamily: SANS, color: '#c8d8ff' }}>{user.company}</span>
            </div>
          )}
          {user.location && (
            <div>
              <span style={{ color: '#00d4ff' }}>- </span>
              <span
                style={{
                  display: 'inline-block',
                  minWidth: '80px',
                  color: 'rgba(90, 122, 170, 0.85)',
                }}
              >
                Location:
              </span>
              <span style={{ fontFamily: SANS, color: '#c8d8ff' }}>{user.location}</span>
            </div>
          )}
          {user.blog && (
            <div>
              <span style={{ color: '#00d4ff' }}>- </span>
              <span
                style={{
                  display: 'inline-block',
                  minWidth: '80px',
                  color: 'rgba(90, 122, 170, 0.85)',
                }}
              >
                Blog:
              </span>
              <span style={{ color: '#00ff9d' }}>{user.blog}</span>
            </div>
          )}
        </div>

        {/* 라인 4: Tech Stack */}
        <div className={lineClass(4)} style={{ marginTop: '7px' }}>
          <div>
            <span style={{ color: '#ff6b9d', fontWeight: 500 }}>## </span>
            <span style={{ fontFamily: SANS, color: '#ffffff', fontWeight: 700 }}>Tech Stack</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '3px' }}>
            {techStack.map((item) => (
              <span
                key={item.name}
                style={{
                  fontSize: '10px',
                  padding: '1px 5px',
                  background: hexToRgba(item.color, 0.1),
                  border: `1px solid ${hexToRgba(item.color, 0.4)}`,
                  color: item.color,
                  fontFamily: "'Galmuri11', monospace",
                }}
              >
                {item.name}
              </span>
            ))}
          </div>
        </div>

        {/* 라인 5: 편집 영역 */}
        <div
          className={lineClass(5)}
          style={{
            marginTop: '8px',
            paddingTop: '6px',
            borderTop: '1px dashed rgba(0, 212, 255, 0.15)',
          }}
        >
          <div
            style={{
              fontSize: '9px',
              color: 'rgba(255, 0, 170, 0.55)',
              letterSpacing: '0.08em',
              marginBottom: '3px',
              fontFamily: MONO,
            }}
          >
            // 명령어로 편집 가능
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              flexWrap: 'wrap',
              fontFamily: MONO,
            }}
          >
            <span style={{ color: '#00ff9d' }}>~/{user.login}</span>
            <span style={{ color: 'rgba(200, 216, 255, 0.4)' }}>$</span>
            <span style={{ color: 'rgba(200, 216, 255, 0.5)', fontStyle: 'italic' }}>tech </span>
            <span
              style={{
                display: 'inline-block',
                width: '7px',
                height: '13px',
                background: '#00d4ff',
                verticalAlign: 'middle',
                animation: 'term-blink 1s step-end infinite',
              }}
            />
            <span
              style={{
                marginLeft: '4px',
                padding: '1px 4px',
                background: 'rgba(255, 0, 170, 0.08)',
                border: '0.5px dashed rgba(255, 0, 170, 0.4)',
                color: '#ff00aa',
                fontSize: '9px',
                fontFamily: MONO,
              }}
            >
              add|remove|help
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
