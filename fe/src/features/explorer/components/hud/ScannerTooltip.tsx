import { useEffect, useRef } from 'react';

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues' | null;

interface ScannerTooltipProps {
  hoveredPart: SelectedPart;
}

const PART_DATA = {
  planet: {
    title: 'PLANET CORE',
    label: 'Lines of Code',
    color: 'text-[#64c8ff]',
    borderColor: 'border-[#64c8ff]/30',
    icon: '◈'
  },
  commits: {
    title: 'ORBITAL RINGS',
    label: 'Popularity',
    color: 'text-white',
    borderColor: 'border-white/30',
    icon: '◎'
  },
  prs: {
    title: 'INNER BELT',
    label: 'Pull Requests',
    color: 'text-[#aaffaa]',
    borderColor: 'border-[#aaffaa]/30',
    icon: '⚹'
  },
  issues: {
    title: 'SILVER COMETS',
    label: 'Open Issues',
    color: 'text-[#e0f2fe]',
    borderColor: 'border-[#e0f2fe]/30',
    icon: '☄'
  }
};

export function ScannerTooltip({ hoveredPart }: ScannerTooltipProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);

  // 마우스 이동 추적 (성능을 위해 React state 대신 직접 DOM 제어)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (tooltipRef.current) {
        // 커서 우측 하단으로 약간 띄워서 배치
        const x = e.clientX + 15;
        const y = e.clientY + 15;
        tooltipRef.current.style.transform = `translate(${x}px, ${y}px)`;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  if (!hoveredPart) return null;

  const data = PART_DATA[hoveredPart];

  return (
    <div
      ref={tooltipRef}
      className="fixed top-0 left-0 pointer-events-none z-1000 transition-opacity duration-200 animate-[fade-in_0.2s_ease-out]"
      style={{ willChange: 'transform' }}
    >
      {/* HUD 타겟팅 라인 */}
      <div className={`absolute -top-3 -left-3 w-4 h-4 border-t border-l ${data.borderColor}`} />

      <div className="bg-[oklch(0.1_0.02_220/0.6)] backdrop-blur-md border border-white/5 rounded-r-lg rounded-bl-lg p-2.5 shadow-[0_4px_24px_rgba(0,0,0,0.5)] flex flex-col gap-1 min-w-[140px]">
        <div className="flex items-center gap-1.5">
          <span className={`${data.color} text-[10px] animate-pulse`}>{data.icon}</span>
          <span className={`font-mono-jb text-[9px] tracking-[0.2em] uppercase ${data.color}`}>
            {data.title}
          </span>
        </div>
        <div className="font-sans text-[12px] text-white/90 font-medium tracking-wide pl-4">
          {data.label}
        </div>
      </div>
    </div>
  );
}
