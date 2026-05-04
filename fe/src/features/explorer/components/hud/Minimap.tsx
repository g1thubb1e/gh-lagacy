import type { RepoData } from '../../../../types/github';

export function Minimap({ repos, activeIdx, selectedPart, onWarp, onSelectPart, hue = 220 }: { 
  repos: RepoData[], 
  activeIdx: number, 
  onWarp: (i: number) => void, 
  onSelectPart?: (p: any) => void,
  selectedPart?: string | null, 
  hue?: number 
}) {
  const activeRepo = repos[activeIdx];

  // Proportional dot counts for radar based on real data
  const prDots = Math.min(Math.max(Math.ceil((activeRepo?.prs_count || 0) / 20), 3), 12);
  const issueDots = Math.min(Math.max(Math.ceil((activeRepo?.open_issues_count || 0) / 20), 4), 16);

  return (
    <div className="fixed top-[92px] right-6 z-10 w-[240px] flex flex-col pointer-events-none">

      <div className="bg-(--surface) backdrop-blur-xl rounded-[24px] shadow-(--shadow-card) p-[18px] pointer-events-auto border border-[oklch(1_0_0/0.05)] overflow-hidden">

        <div className="flex justify-between items-center mb-3">
          <span className="font-jetbrains text-[10px] tracking-[0.2em] text-(--text-muted) uppercase">Local Radar</span>
          <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-(--accent) animate-pulse shadow-[0_0_8px_var(--accent-glow)]" />
          </div>
        </div>

        <div className="relative aspect-square rounded-[16px] overflow-hidden bg-[oklch(0_0_0/0.25)] border border-[oklch(1_0_0/0.05)] shadow-inner">
          <svg viewBox="0 0 100 100" className="w-full h-full block">
            <defs>
              <radialGradient id="radar-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={`oklch(0.78 0.14 ${hue})`} stopOpacity="0.12" />
                <stop offset="100%" stopColor={`oklch(0.78 0.14 ${hue})`} stopOpacity="0" />
              </radialGradient>
            </defs>

            <circle cx="50%" cy="50%" r="48" fill="url(#radar-glow)" />

            {/* Grid Lines */}
            <circle cx="50" cy="50" r="12" fill="none" stroke={`oklch(0.78 0.14 ${hue} / 0.1)`} strokeWidth="0.5" />
            <circle cx="50" cy="50" r="24" fill="none" stroke={`oklch(0.78 0.14 ${hue} / 0.1)`} strokeWidth="0.5" />
            <circle cx="50" cy="50" r="36" fill="none" stroke={`oklch(0.78 0.14 ${hue} / 0.1)`} strokeWidth="0.5" strokeDasharray="2 3" />
            <circle cx="50" cy="50" r="46" fill="none" stroke={`oklch(0.78 0.14 ${hue} / 0.05)`} strokeWidth="0.5" />

            {/* Sweep (Slowed down from 4s to 8s and reduced opacity) */}
            <g className="origin-center animate-[ring-spin_8s_linear_infinite] opacity-60">
              <line x1="50" y1="50" x2="50" y2="4" stroke={`oklch(0.78 0.14 ${hue} / 0.3)`} strokeWidth="0.8" />
              <path d="M 50 50 L 50 4 A 46 46 0 0 1 82 17 Z" fill={`oklch(0.78 0.14 ${hue} / 0.06)`} />
            </g>

            {/* Elements */}
            {/* Core (Planet) */}
            <circle
              cx="50" cy="50" r="5"
              fill={selectedPart === 'planet' ? `oklch(0.78 0.14 ${hue})` : `oklch(0.78 0.14 ${hue} / 0.6)`}
              className={`cursor-pointer transition-all hover:r-[7px] ${selectedPart === 'planet' ? 'animate-pulse' : ''}`}
              style={{ filter: `drop-shadow(0 0 4px oklch(0.78 0.14 ${hue} / 0.5))` }}
              onClick={() => onWarp(activeIdx)} // Warp to current repo (re-focus)
              onDoubleClick={() => onSelectPart?.('planet')}
            />

            {/* Rings (Commits) */}
            <circle
              cx="50" cy="50" r="12" fill="none"
              stroke={selectedPart === 'commits' ? `oklch(0.78 0.14 ${hue})` : `oklch(0.78 0.14 ${hue} / 0.2)`}
              strokeWidth={selectedPart === 'commits' ? "2.5" : "4"}
              className="cursor-pointer transition-all hover:stroke-white/40"
              style={{ pointerEvents: 'auto' }}
              onClick={() => onSelectPart?.('commits')}
            />

            {/* PRs (Asteroids) - Reflecting actual count */}
            {Array.from({ length: prDots }).map((_, i) => {
              const a = (i * (360 / prDots) * Math.PI) / 180;
              return (
                <circle 
                  key={i} 
                  cx={50 + 24 * Math.cos(a)} 
                  cy={50 + 24 * Math.sin(a)} 
                  r="1.8" 
                  fill={selectedPart === 'prs' ? `oklch(0.78 0.14 ${hue})` : `oklch(0.78 0.14 ${hue} / 0.4)`} 
                  className="cursor-pointer hover:fill-white transition-colors"
                  onClick={() => onSelectPart?.('prs')}
                />
              );
            })}

            {/* Issues (Distant Asteroids) - Reflecting actual count */}
            {Array.from({ length: issueDots }).map((_, i) => {
              const a = (i * (360 / issueDots) * Math.PI) / 180;
              return (
                <circle 
                  key={i} 
                  cx={50 + 36 * Math.cos(a)} 
                  cy={50 + 36 * Math.sin(a)} 
                  r="1.5" 
                  fill={selectedPart === 'issues' ? `oklch(0.78 0.14 ${hue})` : `oklch(0.78 0.14 ${hue} / 0.3)`} 
                  className="cursor-pointer hover:fill-white transition-colors"
                  onClick={() => onSelectPart?.('issues')}
                />
              );
            })}
          </svg>

          {/* Label Overlays */}
          <div className="absolute bottom-3 left-3 flex flex-col gap-0.5 pointer-events-none">
            <div className="font-jetbrains text-[8px] text-(--text-muted) tracking-tighter uppercase">
              System: <span className="text-(--text)">{activeRepo?.name || 'Unknown'}</span>
            </div>
            <div className="font-jetbrains text-[7px] text-(--accent) tracking-tighter opacity-80">
              {selectedPart ? `Targeting: ${selectedPart.toUpperCase()}` : 'Sector Clear'}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
