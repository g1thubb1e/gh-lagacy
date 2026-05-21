import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';
import { useGridWalkInteractionStore } from '../../stores/gridWalkInteractionStore';
import { useMyContributionCalendar } from '../../hooks/useProfile';
import { useWinterThemeStore } from '../../stores/winterThemeStore';
import { calculateContributionStats } from '../../utils/contributionStats';
import { useDevControls } from '../../../../hooks/useDevControls';
import {
  buildContributionMatrix,
  dateToMatrixPosition,
  WEEKS,
  DAYS_PER_WEEK,
} from '../../utils/contributionMatrix';

const MONTH_NAMES = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const CELL_STYLE: CSSProperties[] = [
  { background: '#0d2238', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.04)' },
  { background: '#114b6f', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.04)' },
  { background: '#157aa3', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.04)' },
  { background: '#00b8e5', boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.06), 0 0 4px rgba(0,184,229,0.5)' },
  { background: '#6cf3ff', boxShadow: '0 0 0 1px #00d4ff, 0 0 10px #66e8ff' },
];

const ArrowIcon = () => (
  <span className="inline-flex items-center justify-center mr-1.5" style={{ width: '10px', height: '10px' }}>
    <svg className="w-2.5 h-2.5 fill-current " viewBox="0 0 100 100" style={{ display: 'block' }}>
      <polygon points="20,10 80,50 20,90" />
    </svg>
  </span>
);

// 타이핑 애니메이션을 위한 유틸리티 컴포넌트
// inline-grid를 사용하여 레이아웃 흔들림(Layout Shift)을 방지합니다.
function Typewriter({ text, active, delay = 0, speed = 30 }: { text: string | number | undefined; active: boolean; delay?: number; speed?: number }) {
  const [displayed, setDisplayed] = useState('');
  const str = text !== undefined && text !== null ? String(text) : '';

  useEffect(() => {
    if (active) {
      setDisplayed('');
      let i = 0;
      if (str.length === 0) return;

      let interval: ReturnType<typeof setInterval>;

      const timeout = setTimeout(() => {
        interval = setInterval(() => {
          i++;
          setDisplayed(str.slice(0, i));
          if (i >= str.length) clearInterval(interval);
        }, speed);
      }, delay);

      return () => {
        clearTimeout(timeout);
        if (interval) clearInterval(interval);
      };
    }
  }, [active, str, delay, speed]);

  return (
    <span style={{ display: 'inline-grid' }}>
      <span style={{ gridArea: '1 / 1', visibility: 'hidden', pointerEvents: 'none' }}>{str || ' '}</span>
      <span style={{ gridArea: '1 / 1' }}>{displayed}</span>
    </span>
  );
}

function computeMonthLabels(): string[] {
  const today = new Date();
  const lastSunday = new Date(today);
  lastSunday.setDate(today.getDate() - today.getDay());
  const gridStart = new Date(lastSunday);
  gridStart.setDate(lastSunday.getDate() - (WEEKS - 1) * DAYS_PER_WEEK);

  const labels: string[] = Array(WEEKS).fill('');
  let lastMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + w * DAYS_PER_WEEK);
    const m = d.getMonth();
    if (m !== lastMonth) {
      labels[w] = MONTH_NAMES[m];
      lastMonth = m;
    }
  }
  return labels;
}

function StatBox({ label, labelKr, children, active = false, delay = 0 }: { label: string; labelKr: string; children: ReactNode; active?: boolean; delay?: number }) {
  return (
    <div className="p-3" style={{ border: '1px solid #1f7a99', background: 'rgba(0,212,255,0.025)' }}>
      <div className="font-pixel text-[11px] tracking-wide uppercase mb-2 leading-snug flex items-center" style={{ color: '#6892b0' }}>
        <ArrowIcon /> <Typewriter text={label} active={active} delay={delay} />
      </div>
      <div className="font-sans text-[11px] font-medium mt-[-2px] mb-2 normal-case tracking-normal" style={{ color: '#9cc8e0' }}>
        <Typewriter text={labelKr} active={active} delay={delay + 100} speed={50} />
      </div>
      {children}
    </div>
  );
}

function BigNum({ value, unit, tone = 'normal', active = false, delay = 0 }: { value: string | number; unit?: string; tone?: 'cyan' | 'muted' | 'normal'; active?: boolean; delay?: number }) {
  const numStyle: CSSProperties =
    tone === 'cyan'
      ? { color: '#00d4ff', textShadow: '0 0 10px rgba(0,212,255,0.5)' }
      : tone === 'muted'
        ? { color: '#6892b0' }
        : { color: '#d6f4ff' };
  return (
    <div className="font-sans font-bold text-[28px] leading-none tracking-tight flex items-baseline" style={numStyle}>
      <Typewriter text={value} active={active} delay={delay + 200} speed={40} />
      {unit && (
        <span className="font-pixel text-[11px] ml-1.5 font-normal" style={{ color: '#6892b0' }}>
          <Typewriter text={unit} active={active} delay={delay + 300} speed={20} />
        </span>
      )}
    </div>
  );
}

function SkeletonPanel() {
  return (
    <div className="flex flex-col gap-3">
      <div className="h-12 rounded animate-pulse" style={{ background: 'rgba(0,212,255,0.06)' }} />
      <div className="h-20 rounded animate-pulse" style={{ background: 'rgba(0,212,255,0.04)' }} />
      <div className="grid grid-cols-2 gap-2.5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 rounded animate-pulse" style={{ background: 'rgba(0,212,255,0.06)' }} />
        ))}
      </div>
    </div>
  );
}

const SNOW_PARTICLES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 7) % 100}%`,
  delay: `${(i * 0.3) % 3}s`,
  duration: `${2.5 + (i * 0.2) % 2}s`,
  size: i % 3 === 0 ? 5 : i % 3 === 1 ? 3 : 4,
  opacity: 0.6 + (i % 4) * 0.1,
}));

export default function KioskCloseupPanel() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    // 마운트 직후 다음 프레임에 visible=true → CSS transition + Typewriter 시작
    const id = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(id);
  }, []);
  const mode = useKioskInteractionStore((s) => s.mode);
  const exitCloseup = useKioskInteractionStore((s) => s.exitCloseup);
  const isWinter = useWinterThemeStore((s) => s.isWinter);
  const toggleWinter = useWinterThemeStore((s) => s.toggleWinter);

  const [winterLabel, setWinterLabel] = useState(isWinter ? '여름 테마' : '겨울 테마');
  useEffect(() => {
    setWinterLabel(isWinter ? '겨울' : '여름');
  }, [isWinter]);

  // 토글 켤 때만 3초간 눈 표시 (꺼지면 즉시 중단)
  const [showSnow, setShowSnow] = useState(false);
  const [snowFading, setSnowFading] = useState(false);

  useEffect(() => {
    if (isWinter) {
      setSnowFading(false);
      setShowSnow(true);
      const fadeTimer = setTimeout(() => setSnowFading(true), 3000);
      const removeTimer = setTimeout(() => setShowSnow(false), 3000 + 3000); // 최대 파티클 duration만큼 대기
      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(removeTimer);
      };
    } else {
      setSnowFading(true);
      const removeTimer = setTimeout(() => setShowSnow(false), 3000);
      return () => clearTimeout(removeTimer);
    }
  }, [isWinter]);
  const dev = useDevControls('Kiosk CloseupPanel', {
    offsetX: { value: 0.10, min: -1, max: 1, step: 0.001 },
    offsetZ: { value: 0.05, min: -1, max: 1, step: 0.001 },
    scale: { value: 0.33, min: 0.001, max: 10, step: 0.0005 },
  });

  const { data: calendar, isLoading, error } = useMyContributionCalendar();

  // 무거운 연산은 useMemo로 캐싱하여 리렌더링 시 프레임 드랍 방지
  const stats = useMemo(() => calculateContributionStats(calendar), [calendar]);
  const matrix = useMemo(() => buildContributionMatrix(calendar), [calendar]);
  const monthLabels = useMemo(() => computeMonthLabels(), []);
  const peakPos = useMemo(
    () => (stats.peakDay ? dateToMatrixPosition(stats.peakDay.date) : null),
    [stats.peakDay],
  );

  const totalCells = WEEKS * DAYS_PER_WEEK;
  const density = useMemo(() => ((stats.activeDays / totalCells) * 100).toFixed(1), [stats.activeDays, totalCells]);



  useEffect(() => {
    if (mode === 'closeup') {
      useInputLockStore.getState().lock();
    } else {
      useInputLockStore.getState().unlock();
    }
  }, [mode]);

  useEffect(() => {
    return () => {
      useInputLockStore.getState().unlock();
    };
  }, []);

  // 182개 셀 객체 생성도 useMemo로 캐싱
  const cells = useMemo(() => {
    const arr: { row: number; col: number; level: number }[] = [];
    for (let col = 0; col < WEEKS; col++) {
      for (let row = 0; row < DAYS_PER_WEEK; row++) {
        const isPeak = peakPos?.col === col && peakPos?.row === row;
        const raw = matrix[row]?.[col] ?? 0;
        const level = Math.min(isPeak ? Math.max(raw, 4) : raw, 4);
        arr.push({ row, col, level });
      }
    }
    return arr;
  }, [matrix, peakPos]);

  const peakDateFormatted = useMemo(() => stats.peakDay?.date.replace(/-/g, '·'), [stats.peakDay]);

  return (
    <Html
      transform
      distanceFactor={1}
      position={[0, dev.offsetX, dev.offsetZ]}
      scale={dev.scale}
      occlude={false}
      style={{ pointerEvents: visible ? 'auto' : 'none' }}
    >
      <div
        className={`relative flex flex-col  select-none ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
          }`}
        style={{
          width: '470px',
          maxHeight: '100vh',
          overflowY: 'auto',
          background: '#000',
          padding: '20px 16px',
          border: '1.5px solid #000',
          boxShadow: 'none',
        }}
      >
        {/* 눈 효과 — 겨울 토글 시 3초간만 표시 */}
        {showSnow && (
          <>
            <style>{`
              @keyframes snowfall {
                0%   { transform: translateY(0px);   opacity: 0; }
                5%   { opacity: 0; }
                15%  { opacity: 1; }
                90%  { opacity: 1; }
                100% { transform: translateY(650px); opacity: 0; }
              }
            `}</style>
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0,
              opacity: snowFading ? 0 : 1,
              transition: 'opacity 2s ease',
            }}>
              {SNOW_PARTICLES.map(p => (
                <div
                  key={p.id}
                  style={{
                    position: 'absolute',
                    top: -10,
                    left: p.left,
                    width: p.size,
                    height: p.size,
                    borderRadius: '50%',
                    background: '#e8f4ff',
                    opacity: p.opacity,
                    animation: `snowfall ${p.duration} ${p.delay} infinite linear`,
                  }}
                />
              ))}
            </div>
          </>
        )}
        {/* Heading */}
        <div className="mb-4 pb-3" style={{ borderBottom: '1px solid #112030', position: 'relative', zIndex: 1 }}>
          <div className="flex items-center justify-between">
            <h2
              className="font-sans font-bold text-[28px] leading-none tracking-tight m-0 flex items-center"
              style={{ color: '#d6f4ff', textShadow: '0 0 24px rgba(0,212,255,0.45)' }}
            >
              <ArrowIcon /> <Typewriter text="CONTRIBUTIONS" active={visible} delay={100} speed={30} />
            </h2>
            <div
              className="font-pixel text-[11px] tracking-wide flex items-center gap-1.5 cursor-pointer transition-colors duration-150"
              style={{ color: '#6892b0' }}
              onClick={exitCloseup}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#d6f4ff';
                (e.currentTarget.querySelector('kbd') as HTMLElement).style.borderColor = '#00d4ff';
                (e.currentTarget.querySelector('kbd') as HTMLElement).style.color = '#d6f4ff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#6892b0';
                (e.currentTarget.querySelector('kbd') as HTMLElement).style.borderColor = '#1f7a99';
                (e.currentTarget.querySelector('kbd') as HTMLElement).style.color = '#9cc8e0';
              }}
            >              <kbd
              className="font-pixel text-[10px] px-1.5 py-0.5"
              style={{ border: '1px solid #1f7a99', background: 'rgba(0,212,255,0.08)', color: '#9cc8e0' }}
            >
                E
              </kbd>
              <span><Typewriter text="to close" active={visible} delay={200} speed={30} /></span>
            </div>
          </div>
          <div className="font-pixel text-[10px] tracking-wide mt-1.5" style={{ color: '#6892b0' }}>
            <Typewriter text="LAST 26 WEEKS · GITHUB ACTIVITY" active={visible} delay={300} speed={20} />
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          {isLoading ? (
            <SkeletonPanel />
          ) : error ? (
            <div className="font-pixel text-[12px] py-4 text-center" style={{ color: '#ff6b6b' }}>
              {'> ERR: 데이터를 불러오지 못했습니다'}
            </div>
          ) : (
            <>
              {/* Matrix & BEST DAY */}
              <div className="grid grid-cols-[1fr_auto] gap-3 mb-4">
                {/* Left: Matrix */}
                <div className="flex-1 min-w-0">
                  {/* Month axis */}
                  <div
                    className="mb-1.5 font-pixel text-[9px] tracking-wide"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `18px repeat(${WEEKS}, 1fr)`,
                      gap: '2px',
                      color: '#6892b0',
                    }}
                  >
                    <span />
                    {monthLabels.map((label, i) => (
                      <span key={i}>
                        <Typewriter text={label} active={visible} delay={400 + i * 30} speed={20} />
                      </span>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '18px 1fr', gap: '4px', alignItems: 'start' }}>
                    {/* Day-of-week axis */}
                    <div
                      className="font-pixel text-[9px]"
                      style={{
                        display: 'grid',
                        gridTemplateRows: `repeat(${DAYS_PER_WEEK}, 1fr)`,
                        gap: '2px',
                        color: '#6892b0',
                      }}
                    >
                      {['', 'M', '', 'W', '', 'F', ''].map((d, i) => (
                        <span key={i} style={{ height: '12px', lineHeight: '12px' }}>
                          <Typewriter text={d} active={visible} delay={400 + i * 50} speed={20} />
                        </span>
                      ))}
                    </div>

                    {/* Cells */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${WEEKS}, 1fr)`,
                        gridTemplateRows: `repeat(${DAYS_PER_WEEK}, 1fr)`,
                        gridAutoFlow: 'column',
                        gap: '2px',
                      }}
                    >
                      {cells.map(({ row, col, level }) => (
                        <div
                          key={`${col}-${row}`}
                          style={{
                            aspectRatio: '1 / 1',
                            transition: 'opacity 0.2s ease, filter 0.12s ease',
                            opacity: visible ? 1 : 0,
                            transitionDelay: visible ? `${300 + (col * DAYS_PER_WEEK + row) * 1.5}ms` : '0ms',
                            ...CELL_STYLE[level]
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Legend */}
                  <div
                    className="mt-2.5 flex items-center justify-between font-pixel text-[10px] tracking-wide"
                    style={{ color: '#6892b0' }}
                  >
                    <span><Typewriter text={`n = ${totalCells}`} active={visible} delay={1200} speed={20} /></span>
                    <span className="flex items-center gap-1">
                      <span><Typewriter text="LESS" active={visible} delay={1300} speed={20} /></span>
                      {[0, 1, 2, 3, 4].map((l) => (
                        <div
                          key={l}
                          style={{
                            width: '10px',
                            height: '10px',
                            background: CELL_STYLE[l].background as string,
                            boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.08)',
                            transition: 'opacity 0.2s ease',
                            opacity: visible ? 1 : 0,
                            transitionDelay: visible ? `${1400 + l * 50}ms` : '0ms',
                          }}
                        />
                      ))}
                      <span><Typewriter text="MORE" active={visible} delay={1600} speed={20} /></span>
                    </span>
                  </div>
                </div>

                {/* Right: BEST DAY Card */}
                {stats.peakDay && (
                  <div
                    className="w-[125px] p-3 flex flex-col justify-between"
                    style={{
                      border: '1px solid #1f7a99',
                      background: 'rgba(0,212,255,0.025)',
                    }}
                  >
                    <div>
                      <div className="font-pixel text-[10px] tracking-wide uppercase mb-1 flex items-center" style={{ color: '#6892b0' }}>
                        <ArrowIcon /> <Typewriter text="BEST" active={visible} delay={500} speed={30} />
                      </div>
                      <div className="font-sans text-[9px] normal-case tracking-normal mb-2" style={{ color: '#9cc8e0' }}>
                        <Typewriter text="최고 기여일" active={visible} delay={600} speed={40} />
                      </div>
                      <div
                        className="font-sans font-bold text-[14px] leading-tight tracking-tight break-all"
                        style={{ color: '#00d4ff', textShadow: '0 0 8px rgba(0,212,255,0.4)' }}
                      >
                        <Typewriter text={peakDateFormatted} active={visible} delay={700} speed={30} />
                      </div>
                    </div>
                    <div className="font-pixel text-[10px] tracking-wide mt-2" style={{ color: '#4cd09a' }}>
                      <Typewriter text={`+${stats.peakDay.count} EVTS`} active={visible} delay={850} speed={20} />
                    </div>
                  </div>
                )}
              </div>

              {/* Actions: WALK & WINTER MODE */}
              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <button
                  type="button"
                  className="font-pixel text-[12px] tracking-wide uppercase py-3 px-3 cursor-pointer transition-colors duration-150"
                  style={{
                    border: '1px solid #1f7a99',
                    background: 'transparent',
                    color: '#d6f4ff',
                    display: 'grid',
                    gap: '4px',
                    justifyItems: 'center',
                  }}
                  onClick={() => {
                    exitCloseup();
                    useInputLockStore.getState().lock();
                    useGridWalkInteractionStore.getState().setTransitioning();
                    setTimeout(() => {
                      useGridWalkInteractionStore.getState().enterWalk();
                    }, 800);
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget;
                    el.style.background = 'rgba(0,212,255,0.1)';
                    el.style.borderColor = '#00d4ff';
                    el.style.boxShadow = '0 0 16px rgba(0,212,255,0.25)';
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget;
                    el.style.background = 'transparent';
                    el.style.borderColor = '#1f7a99';
                    el.style.boxShadow = 'none';
                  }}
                >
                  <span className="text-[10px] flex items-center" style={{ color: '#6892b0' }}>
                    <ArrowIcon /> <Typewriter text="WALK" active={visible} delay={700} speed={30} />
                  </span>
                  <span className="font-sans text-[15px] font-semibold normal-case tracking-normal" style={{ color: '#d6f4ff' }}>
                    <Typewriter text="걷기" active={visible} delay={800} speed={40} />
                  </span>
                </button>

                <button
                  type="button"
                  className="font-pixel text-[12px] tracking-wide uppercase py-3 px-3 cursor-pointer transition-all duration-150"
                  style={{
                    border: `1px solid ${isWinter ? '#00d4ff' : '#1f7a99'}`,
                    background: isWinter ? '#00d4ff' : 'transparent',
                    boxShadow: isWinter ? '0 0 18px rgba(0,212,255,0.5)' : 'none',
                    display: 'grid',
                    gap: '4px',
                    justifyItems: 'center',
                  }}
                  onClick={toggleWinter}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget;
                    if (!isWinter) {
                      el.style.background = 'rgba(0,212,255,0.1)';
                      el.style.borderColor = '#00d4ff';
                      el.style.boxShadow = '0 0 16px rgba(0,212,255,0.25)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget;
                    if (!isWinter) {
                      el.style.background = 'transparent';
                      el.style.borderColor = '#1f7a99';
                      el.style.boxShadow = 'none';
                    }
                  }}
                >
                  <span
                    className="text-[10px] flex items-center"
                    style={{ color: isWinter ? 'rgba(5,16,30,0.65)' : '#6892b0' }}
                  >
                    <ArrowIcon /> <Typewriter text="현재 테마" active={visible} delay={750} speed={30} />
                  </span>
                  <span
                    className="font-sans text-[15px] font-semibold normal-case tracking-normal"
                    style={{ color: isWinter ? '#05101e' : '#d6f4ff' }}
                  >
                    <Typewriter text={winterLabel} active={visible} delay={750} speed={60} />
                  </span>
                </button>
              </div>

              {/* Total Contributions */}
              <section className="mb-4">
                <div
                  className="font-pixel text-[11px] tracking-wide uppercase mb-2 flex items-center"
                  style={{ color: '#6892b0' }}
                >
                  <ArrowIcon /> <Typewriter text="TOTAL CONTRIBUTIONS" active={visible} delay={600} speed={20} />
                  <span className="font-sans text-[11px] font-medium normal-case tracking-normal ml-2">
                    <Typewriter text="이번 기간 총 기여 수" active={visible} delay={750} speed={40} />
                  </span>
                </div>
                <div
                  className="font-sans font-bold text-[56px] leading-none tracking-tight"
                  style={{ color: '#d6f4ff', textShadow: '0 0 20px rgba(0,212,255,0.5)' }}
                >
                  <Typewriter text={stats.totalContributions} active={visible} delay={850} speed={40} />
                  <span className="font-pixel text-[12px] ml-2 font-normal" style={{ color: '#6892b0' }}>
                    <Typewriter text="EVENTS" active={visible} delay={1000} speed={20} />
                  </span>
                </div>
              </section>

              {/* Stats 2×2 */}
              <div className="grid grid-cols-2 gap-2.5 mb-4">
                <StatBox label="MAX STREAK" labelKr="최장 연속 일수" active={visible} delay={800}>
                  <BigNum value={stats.longestStreak} unit="DAYS" tone={stats.longestStreak > 0 ? 'cyan' : 'muted'} active={visible} delay={1000} />
                </StatBox>
                <StatBox label="CURRENT STREAK" labelKr="현재 연속 일수" active={visible} delay={900}>
                  <BigNum value={stats.currentStreak} unit="DAYS" tone={stats.currentStreak > 0 ? 'cyan' : 'muted'} active={visible} delay={1100} />
                </StatBox>
                <StatBox label="ACTIVE DAYS" labelKr="활동일 수" active={visible} delay={1000}>
                  <BigNum value={stats.activeDays} unit={`/ ${totalCells}`} active={visible} delay={1200} />
                </StatBox>
                <StatBox label="DENSITY" labelKr="활동 밀도" active={visible} delay={1100}>
                  <BigNum value={density} unit="%" active={visible} delay={1300} />
                </StatBox>
              </div>


            </>
          )}
        </div>
      </div>
    </Html>
  );
}