import type { RepoData } from '../../../../types/github';

export function Minimap({ repos, activeIdx, onWarp, hue = 220 }: { repos: RepoData[], activeIdx: number, onWarp: (i: number) => void, hue?: number }) {
  return (
    <div className="fixed top-[92px] right-6 z-10 w-[280px] xl:w-[240px] bg-(--surface) backdrop-blur-[20px] rounded-[16px] shadow-(--shadow-tile) p-[14px_14px_12px] flex flex-col gap-2.5">
      <div className="flex justify-between items-center font-jetbrains text-[10px] tracking-[0.2em] text-(--text-muted)">
        <span>STAR CHART</span>
        <span className="text-(--accent)">{String(repos.length).padStart(2, '0')} SYSTEMS</span>
      </div>
      <div className="rounded-[10px] overflow-hidden h-[120px] lg:h-[100px]" style={{ background: `radial-gradient(circle at 50% 50%, oklch(0.18 0.04 ${hue} / 0.6), oklch(0.08 0.02 ${hue} / 0.6))` }}>
        <svg viewBox="0 0 200 130" className="w-full h-full block" preserveAspectRatio="xMidYMid meet">
          <defs>
            <radialGradient id="mmCenter" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor={`oklch(0.5 0.1 ${hue})`} stopOpacity="0.35" />
              <stop offset="100%" stopColor={`oklch(0.5 0.1 ${hue})`} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="200" height="130" fill="url(#mmCenter)" />
          {/* grid */}
          {Array.from({ length: 6 }, (_, i) => (
            <line key={"h" + i} x1="0" x2="200" y1={(i + 1) * 130 / 7} y2={(i + 1) * 130 / 7}
              stroke={`oklch(0.5 0.05 ${hue} / 0.08)`} strokeWidth="0.4" />
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <line key={"v" + i} y1="0" y2="130" x1={(i + 1) * 200 / 9} x2={(i + 1) * 200 / 9}
              stroke={`oklch(0.5 0.05 ${hue} / 0.08)`} strokeWidth="0.4" />
          ))}
          {/* connecting lines */}
          {repos.map((_, i) =>
            i < repos.length - 1 ? (
              <line key={"l" + i}
                x1={20 + i * 53} y1={20 + (i % 2) * 70}
                x2={20 + (i + 1) * 53} y2={20 + ((i + 1) % 2) * 70}
                stroke={`oklch(0.7 0.1 ${hue} / 0.25)`} strokeWidth="0.5" strokeDasharray="2 3" />
            ) : null
          )}
          {repos.map((r, i) => {
            const x = 20 + i * 53;
            const y = 20 + (i % 2) * 70;
            const active = i === activeIdx;
            return (
              <g key={r.id} className="cursor-pointer" onClick={() => onWarp(i)}>
                <circle cx={x} cy={y} r={active ? 8 : 4}
                  fill={active ? `oklch(0.78 0.16 ${hue})` : `oklch(0.5 0.1 ${hue} / 0.4)`}
                />
                {active && (
                  <circle cx={x} cy={y} r="11" fill="none"
                    stroke={`oklch(0.78 0.16 ${hue})`} strokeWidth="0.6">
                    <animate attributeName="r" values="9;14;9" dur="2.4s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.8;0;0.8" dur="2.4s" repeatCount="indefinite" />
                  </circle>
                )}
                <text x={x} y={y + (i % 2 ? -12 : 16)} fill={`oklch(0.85 0.04 ${hue})`}
                  fontSize="6" textAnchor="middle" fontFamily="JetBrains Mono, monospace"
                  opacity={active ? 1 : 0.55}>
                  0{i + 1}G
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="flex items-center gap-2 font-jetbrains text-[10.5px] text-(--text-dim) tracking-[0.12em]">
        <span className="w-1.5 h-1.5 rounded-full bg-(--accent) shadow-[0_0_8px_var(--accent)]" /> 현재 위치 · 0{activeIdx + 1}G
      </div>
    </div>
  );
}
