import { useState, useEffect } from 'react';
import type { RepoData } from '../../../../types/github';

export function Minimap({ repos, activeIdx, selectedPart, onWarp, onSelectPart, onHoverPart, hue = 220 }: {
  repos: RepoData[],
  activeIdx: number,
  onWarp: (i: number) => void,
  onSelectPart?: (p: any) => void,
  onHoverPart?: (p: any) => void,
  selectedPart?: string | null,
  hue?: number
}) {
  const activeRepo = repos[activeIdx];
  const [radarAngle, setRadarAngle] = useState(0);

  // Sync radar angle for both the sweep animation and the dot highlights
  useEffect(() => {
    let frameId: number;
    const duration = 8000; // 8 seconds for a full rotation
    const startTime = performance.now();

    const update = (now: number) => {
      const elapsed = now - startTime;
      setRadarAngle((elapsed % duration) / duration * 360);
      frameId = requestAnimationFrame(update);
    };

    frameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameId);
  }, []);

  // Proportional dot counts for radar based on real data
  const prDots = Math.min(Math.max(Math.ceil((activeRepo?.prs_count || 0) / 20), 3), 12);
  const issueDots = Math.min(Math.max(Math.ceil((activeRepo?.open_issues_count || 0) / 20), 4), 16);

  // Helper to check if a dot at a specific angle (in degrees) is within the 45-degree radar sweep
  const isTargeted = (dotAngle: number) => {
    const start = (radarAngle + 270) % 360;
    const end = (radarAngle + 315) % 360;
    const normalizedDot = (dotAngle + 360) % 360;

    if (start < end) {
      return normalizedDot >= start && normalizedDot <= end;
    }
    return normalizedDot >= start || normalizedDot <= end;
  };

  return (
    <div className="fixed top-[92px] right-6 z-10 w-[240px] flex flex-col pointer-events-none">

      <div className="bg-(--surface) backdrop-blur-xl rounded-[24px] shadow-(--shadow-card) p-[18px] pointer-events-auto border border-[oklch(1_0_0/0.05)] overflow-hidden">

        <div className="flex justify-between items-center mb-3">
          <span className="font-mono-jb text-[10px] tracking-[0.2em] text-(--text-muted) uppercase">Local Radar</span>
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

            <circle cx="50" cy="50" r="48" fill="url(#radar-glow)" />

            {/* Grid Lines */}
            <circle cx="50" cy="50" r="12" className="fill-none stroke-width-[0.5]" stroke={`oklch(0.78 0.14 ${hue} / 0.1)`} />
            <circle cx="50" cy="50" r="24" className="fill-none stroke-width-[0.5]" stroke={`oklch(0.78 0.14 ${hue} / 0.1)`} />
            <circle cx="50" cy="50" r="36" className="fill-none stroke-width-[0.5] stroke-dash-2-3" stroke={`oklch(0.78 0.14 ${hue} / 0.1)`} style={{ strokeDasharray: '2 3' }} />
            <circle cx="50" cy="50" r="46" className="fill-none stroke-width-[0.5]" stroke={`oklch(0.78 0.14 ${hue} / 0.05)`} />

            {/* Sweep - High-frequency transform kept inline for performance */}
            <g
              style={{ transform: `rotate(${radarAngle}deg)` }}
              className="origin-[50px_50px] opacity-60"
            >
              <line x1="50" y1="50" x2="50" y2="4" className="stroke-width-[0.8]" stroke={`oklch(0.78 0.14 ${hue} / 0.3)`} />
              <path d="M 50 50 L 50 4 A 46 46 0 0 1 82 17 Z" fill={`oklch(0.78 0.14 ${hue} / 0.06)`} />
            </g>

            {/* Elements */}
            {/* Core (Planet) */}
            <circle
              cx="50" cy="50" r="5"
              fill={selectedPart === 'planet' ? `oklch(0.78 0.14 ${hue})` : `oklch(0.78 0.14 ${hue} / 0.6)`}
              className={`cursor-pointer transition-all hover:r-[7px] ${selectedPart === 'planet' ? 'animate-pulse' : ''}`}
              style={{ filter: `drop-shadow(0 0 4px oklch(0.78 0.14 ${hue} / 0.5))` }}
              onClick={() => {
                onWarp(activeIdx);
                onSelectPart?.('planet');
              }}
              onMouseEnter={() => onHoverPart?.('planet')}
              onMouseLeave={() => onHoverPart?.(null)}
            />

            {/* Rings (Commits) */}
            <circle
              cx="50" cy="50" r="12"
              fill="none"
              stroke={selectedPart === 'commits' ? `oklch(0.78 0.14 ${hue})` : `oklch(0.78 0.14 ${hue} / 0.2)`}
              strokeWidth={selectedPart === 'commits' ? "2.5" : "4"}
              className="cursor-pointer transition-all hover:stroke-white/40 pointer-events-auto"
              onClick={() => onSelectPart?.('commits')}
              onMouseEnter={() => onHoverPart?.('commits')}
              onMouseLeave={() => onHoverPart?.(null)}
            />

            {/* PRs (Asteroids) */}
            {Array.from({ length: prDots }).map((_, i) => {
              const deg = i * (360 / prDots);
              const rad = (deg * Math.PI) / 180;
              const highlighted = isTargeted(deg);

              return (
                <circle
                  key={i}
                  cx={50 + 24 * Math.cos(rad)}
                  cy={50 + 24 * Math.sin(rad)}
                  r={highlighted ? "2.0" : "1.8"}
                  fill={selectedPart === 'prs' || highlighted
                    ? `oklch(0.95 0.14 ${hue} / 0.7)`
                    : `oklch(0.78 0.14 ${hue} / 0.4)`
                  }
                  className="cursor-pointer hover:fill-white transition-all duration-500 ease-out"
                  style={{
                    filter: highlighted ? `drop-shadow(0 0 2px oklch(0.70 0.14 ${hue} / 0.5))` : 'none'
                  }}
                  onClick={() => onSelectPart?.('prs')}
                  onMouseEnter={() => onHoverPart?.('prs')}
                  onMouseLeave={() => onHoverPart?.(null)}
                />
              );
            })}

            {/* Issues (Distant Asteroids) */}
            {Array.from({ length: issueDots }).map((_, i) => {
              const deg = i * (360 / issueDots);
              const rad = (deg * Math.PI) / 180;
              const highlighted = isTargeted(deg);

              return (
                <circle
                  key={i}
                  cx={50 + 36 * Math.cos(rad)}
                  cy={50 + 36 * Math.sin(rad)}
                  r={highlighted ? "1.6" : "1.5"}
                  fill={selectedPart === 'issues' || highlighted
                    ? `oklch(0.90 0.14 ${hue} / 0.6)`
                    : `oklch(0.78 0.14 ${hue} / 0.3)`
                  }
                  className="cursor-pointer hover:fill-white transition-all duration-500 ease-out"
                  style={{
                    filter: highlighted ? `drop-shadow(0 0 2px oklch(0.70 0.14 ${hue} / 0.4))` : 'none'
                  }}
                  onClick={() => onSelectPart?.('issues')}
                  onMouseEnter={() => onHoverPart?.('issues')}
                  onMouseLeave={() => onHoverPart?.(null)}
                />
              );
            })}
          </svg>

          {/* Label Overlays */}
          <div className="absolute bottom-3 left-3 flex flex-col gap-0.5 pointer-events-none">
            <div className="font-mono-jb text-[8px] text-(--text-muted) tracking-tighter uppercase">
              System: <span className="text-(--text)">{activeRepo?.name || 'Unknown'}</span>
            </div>
            <div className="font-mono-jb text-[7px] text-(--accent) tracking-tighter opacity-80">
              {selectedPart ? `Targeting: ${selectedPart.toUpperCase()}` : 'Sector Clear'}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

