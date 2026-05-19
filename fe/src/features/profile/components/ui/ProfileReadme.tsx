import './ProfileReadme.css';
import type { Stack } from '../techstack/types/techStackTypes';
import type { MyProfile } from '../../types/profile';

interface ProfileReadmeProps {
  user: MyProfile;
  techStack: Stack[];
  isFirstOpen: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function ProfileReadme({ user, techStack, isFirstOpen }: ProfileReadmeProps) {
  const lineClass = (n: number) => (isFirstOpen ? `term-line-${n}` : '');
  const containerClass = isFirstOpen ? 'terminal-slide-in' : 'terminal-crt-flash';

  return (
    <div
      className={`${containerClass} relative w-[380px] border border-cyan-neon/40 px-3.5 py-3 overflow-hidden bg-[rgba(5,8,20,0.95)] shadow-[0_4px_16px_rgba(0,212,255,0.15)]`}
    >
      {/* 스캔라인 오버레이 */}
      <div
        className="absolute inset-x-0 top-0 h-full pointer-events-none"
        style={{
          background: 'linear-gradient(180deg, transparent 0%, rgba(0, 212, 255, 0.05) 50%, transparent 100%)',
          animation: 'scan-line 3s linear infinite',
        }}
      />

      {/* 헤더 */}
      <div
        className={`${lineClass(1)} flex justify-between items-center mb-2 font-mono-code text-[9px] tracking-[0.14em]`}
      >
        <span className="text-cyan-neon/55">● README.md</span>
        <span className="text-green-neon/70">CONNECTED</span>
      </div>

      {/* 본문 */}
      <div className="font-mono-code text-[11px] leading-[1.85] text-space-text">
        {/* 라인 1: 명령어 */}
        <div className={lineClass(1)}>
          <span className="text-green-neon">~/{user.username}</span>
          <span className="text-space-text/40"> $ </span>
          <span className="text-space-text/70">cat README.md</span>
        </div>

        {/* 라인 2: ## Profile */}
        <div className={`${lineClass(2)} mt-1.5`}>
          <span className="text-[#ff6b9d] font-medium">## </span>
          <span className="font-sans text-white font-bold">Profile</span>
        </div>

        {/* 라인 3: 프로필 내용 */}
        <div className={lineClass(3)}>
          {user.company && (
            <div>
              <span className="text-cyan-neon">- </span>
              <span className="inline-block min-w-[80px] text-space-muted/85">
                Company:
              </span>
              <span className="font-sans text-space-text">{user.company}</span>
            </div>
          )}
          {user.location && (
            <div>
              <span className="text-cyan-neon">- </span>
              <span className="inline-block min-w-[80px] text-space-muted/85">
                Location:
              </span>
              <span className="font-sans text-space-text">{user.location}</span>
            </div>
          )}
          {user.blog && user.blog.length > 0 && (
            <div>
              <span className="text-cyan-neon">- </span>
              <span className="inline-block min-w-[80px] text-space-muted/85">
                Blog:
              </span>
              <span className="text-green-neon">{user.blog}</span>
            </div>
          )}
        </div>

        {/* 라인 4: Tech Stack */}
        <div className={`${lineClass(4)} mt-[7px]`}>
          <div>
            <span className="text-[#ff6b9d] font-medium">## </span>
            <span className="font-sans text-white font-bold">Tech Stack</span>
          </div>
          <div className="flex flex-wrap gap-1 mt-[3px]">
            {techStack.map((item) => (
              <span
                key={item.techStackUuid}
                className="text-[10px] py-px px-[5px] font-pixel-lg inline-flex items-center gap-1"
                style={{
                  background: hexToRgba(item.color, 0.1),
                  border: `1px solid ${hexToRgba(item.color, 0.4)}`,
                  color: item.color,
                }}
              >
                <img
                  src={item.iconUrl}
                  alt=""
                  className="w-[10px] h-[10px] object-contain"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                {item.name}
              </span>
            ))}
          </div>
        </div>

        {/* 라인 5: 편집 영역 */}
        <div className={`${lineClass(5)} mt-2 pt-1.5 border-t border-dashed border-t-cyan-neon/15`}>
          <div className="text-[9px] text-magenta-neon/55 tracking-[0.08em] mb-[3px] font-mono-code">
            // 명령어로 편집 가능
          </div>
          <div className="flex items-center gap-[5px] flex-wrap font-mono-code">
            <span className="text-green-neon">~/{user.username}</span>
            <span className="text-space-text/40">$</span>
            <span className="text-space-text/50 italic">tech </span>
            <span
              className="inline-block w-[7px] h-[13px] bg-cyan-neon align-middle animate-[term-blink_1s_step-end_infinite]"
            />
            <span
              className="ml-1 py-px px-1 text-magenta-neon text-[9px] font-mono-code bg-[rgba(255,0,170,0.08)] border-[0.5px] border-dashed border-[rgba(255,0,170,0.4)]"
            >
              add|remove|help
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
