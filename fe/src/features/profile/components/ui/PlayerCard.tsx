import './PlayerCard.css';
import type { UserProfile } from '../../types/profileMockData';

interface PlayerCardProps {
  user: UserProfile;
  isMoving: boolean;
}

const GAUGE_MAX = 3000;

export default function PlayerCard({ user, isMoving }: PlayerCardProps) {
  const ratio = Math.min(100, (user.thisYearContributions / GAUGE_MAX) * 100);
  const initials = user.login.slice(0, 2).toUpperCase();

  return (
    <div
      className="w-[368px] m-1.5 p-[3px] bg-[#1a2744] relative"
      style={{
        boxShadow: '0 0 0 2px #0a0e1f, 0 0 0 4px #00d4ff, 0 0 0 6px #0a0e1f, 0 0 24px rgba(0, 212, 255, 0.3)',
      }}
    >
      {/* 상단 광택 라인 */}
      <div
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%)',
        }}
      />

      {/* 메인 영역 */}
      <div className="flex items-stretch gap-2 p-[5px]">
        {/* 아바타 */}
        <div
          className="size-15 shrink-0 bg-[#2d3a5c] border-2 border-cyan-neon flex items-center justify-center overflow-hidden"
          style={{
            boxShadow: 'inset 0 0 0 1px #0a0e1f, 0 0 10px rgba(0, 212, 255, 0.4)',
          }}
        >
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.login}
              className="w-full h-full object-cover [image-rendering:pixelated]"
            />
          ) : (
            <span className="font-pixel font-bold text-[18px] text-cyan-neon">
              {initials}
            </span>
          )}
        </div>

        {/* 우측 정보 영역 */}
        <div className="flex-1 min-w-0 flex flex-col justify-center gap-1">
          {/* 이름 + since + 상태 도트 */}
          <div className="flex items-baseline gap-1.5">
            <span
              className="font-pixel font-bold text-[16px] text-white leading-none"
              style={{ textShadow: '1.5px 1.5px 0 #0a0e1f' }}
            >
              {user.login}
            </span>
            <span className="font-pixel text-[11px] text-cyan-neon/40">
              ·
            </span>
            <span className="font-pixel font-bold text-[12px] text-cyan-neon leading-none">
              {user.activeSince}
            </span>
            {/* 상태 도트 */}
            <div
              className="ml-auto w-[7px] h-[7px] rounded-full"
              style={{
                background: isMoving ? '#ffd700' : '#00ff9d',
                boxShadow: isMoving ? '0 0 5px #ffd700' : '0 0 5px #00ff9d',
                animation: isMoving ? 'pulse-soft 1s infinite' : 'none',
              }}
            />
          </div>

          {/* 역할 라벨 */}
          <div className="font-pixel text-[10px] text-[#ffd700] tracking-[0.06em]">
            {user.bio}
          </div>

          {/* 게이지 영역 */}
          <div>
            <div className="flex justify-between items-baseline mb-[3px]">
              <span className="font-pixel font-bold text-[9px] text-[#ff6b9d] tracking-[0.06em]">
                commits
              </span>
              <span className="font-pixel font-bold text-[11px] text-white">
                {user.thisYearContributions.toLocaleString()}
              </span>
            </div>
            {/* 게이지 바 */}
            <div
              className="h-[9px] bg-[#0a0e1f] border-[1.5px] border-[#1a2744] relative overflow-hidden"
              style={{ boxShadow: 'inset 0 1px 0 rgba(0, 0, 0, 0.4)' }}
            >
              {/* 채워진 부분 */}
              <div
                className="h-full bg-[length:200%_100%]"
                style={{
                  width: `${ratio}%`,
                  background: 'linear-gradient(90deg, #ff3366 0%, #ff6b9d 50%, #ff3366 100%)',
                  animation: 'gauge-shimmer 2s linear infinite',
                  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.3)',
                }}
              />
              {/* 광택 오버레이 */}
              <div
                className="absolute inset-x-0 top-0 h-1/2 pointer-events-none"
                style={{
                  background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.2) 0%, transparent 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
