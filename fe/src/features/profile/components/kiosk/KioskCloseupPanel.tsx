import { useEffect } from 'react';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';
import { useMyContributionCalendar } from '../../hooks/useProfile';
import { calculateContributionStats } from '../../utils/contributionStats';

function StatRow({ label, value, accent = false }: { label: string; value: string | number; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-[#00d4ff]/10">
      <span className="text-[11px] tracking-widest opacity-60 uppercase">{label}</span>
      <span
        className="font-mono text-[13px] font-bold"
        style={accent ? { color: '#00d4ff', textShadow: '0 0 8px #00d4ff88' } : { color: '#e2f0ff' }}
      >
        {value}
      </span>
    </div>
  );
}

function SkeletonRow() {
  return (
    <div className="flex items-center justify-between py-2 border-b border-[#00d4ff]/10">
      <div className="h-3 w-24 rounded bg-[#00d4ff]/10 animate-pulse" />
      <div className="h-3 w-16 rounded bg-[#00d4ff]/15 animate-pulse" />
    </div>
  );
}

export default function KioskCloseupPanel() {
  const mode = useKioskInteractionStore((s) => s.mode);
  const isReady = useKioskInteractionStore((s) => s.isCloseupReady);
  const exitCloseup = useKioskInteractionStore((s) => s.exitCloseup);

  const { data: calendar, isLoading, error } = useMyContributionCalendar();
  const stats = calculateContributionStats(calendar);

  useEffect(() => {
    if (mode === 'closeup') {
      useInputLockStore.getState().lock();
      return () => {
        useInputLockStore.getState().unlock();
      };
    }
  }, [mode]);

  if (mode !== 'closeup' || !isReady) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-auto select-none">
      {/* 반투명 배경 */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, rgba(0,20,40,0.85) 0%, rgba(0,5,20,0.92) 100%)' }}
        onClick={exitCloseup}
      />

      {/* 패널 */}
      <div
        className="relative z-10"
        style={{
          width: '420px',
          background: '#05101e',
          border: '1.5px solid #00d4ff',
          boxShadow: '0 0 40px rgba(0,212,255,0.25), inset 0 0 30px rgba(0,212,255,0.04)',
        }}
      >
        {/* 코너 마커 */}
        {[
          { top: 8, left: 8 },
          { top: 8, right: 8 },
          { bottom: 8, left: 8 },
          { bottom: 8, right: 8 },
        ].map((pos, i) => (
          <span
            key={i}
            className="absolute"
            style={{
              ...pos,
              width: 12,
              height: 12,
              borderTop: i < 2 ? '1.5px solid #00d4ff' : undefined,
              borderBottom: i >= 2 ? '1.5px solid #00d4ff' : undefined,
              borderLeft: i % 2 === 0 ? '1.5px solid #00d4ff' : undefined,
              borderRight: i % 2 === 1 ? '1.5px solid #00d4ff' : undefined,
            }}
          />
        ))}

        {/* 헤더 */}
        <div
          className="px-6 pt-5 pb-4"
          style={{ borderBottom: '1px solid rgba(0,212,255,0.2)' }}
        >
          <div className="text-[9px] tracking-[0.3em] text-[#00d4ff]/50 mb-1 font-mono uppercase">
            STAT KIOSK / CONTRIBUTION LOG
          </div>
          <div
            className="text-[20px] font-mono font-bold tracking-wider"
            style={{ color: '#00d4ff', textShadow: '0 0 16px #00d4ff66' }}
          >
            GITHUB STATS
          </div>
        </div>

        {/* 콘텐츠 */}
        <div className="px-6 py-4">
          {error ? (
            <div className="text-[12px] font-mono text-red-400 py-4 text-center">
              {'> ERR: 데이터를 불러오지 못했습니다'}
            </div>
          ) : isLoading ? (
            <div className="flex flex-col gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonRow key={i} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              <div className="mb-3">
                <div className="text-[10px] tracking-widest opacity-50 font-mono uppercase mb-1">
                  TOTAL CONTRIBUTIONS
                </div>
                <div
                  className="text-[40px] font-mono font-bold leading-none"
                  style={{ color: '#00d4ff', textShadow: '0 0 20px #00d4ff55' }}
                >
                  {stats.totalContributions.toLocaleString()}
                </div>
              </div>

              <div
                className="mb-3 pt-3"
                style={{ borderTop: '1px solid rgba(0,212,255,0.15)' }}
              >
                <StatRow
                  label="최장 연속 일수"
                  value={`${stats.longestStreak}일`}
                  accent={stats.longestStreak > 0}
                />
                <StatRow
                  label="현재 연속 일수"
                  value={`${stats.currentStreak}일`}
                  accent={stats.currentStreak > 0}
                />
                <StatRow label="활동일 수" value={`${stats.activeDays}일`} />
                <StatRow label="휴식일 수" value={`${stats.restDays}일`} />
                {stats.peakDay && (
                  <StatRow
                    label="최고 기여일"
                    value={`${stats.peakDay.date}  +${stats.peakDay.count}`}
                    accent
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {/* 푸터 */}
        <div
          className="px-6 pb-5 flex items-center justify-between"
          style={{ borderTop: '1px solid rgba(0,212,255,0.15)' }}
        >
          <span className="text-[9px] tracking-[0.2em] font-mono opacity-30 uppercase pt-3">
            [ESC] / [E] TO CLOSE
          </span>
          <button
            type="button"
            onClick={exitCloseup}
            className="pt-3 text-[18px] font-mono leading-none cursor-pointer transition-all duration-150"
            style={{ color: '#00d4ff66' }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.color = '#00d4ff';
              (e.currentTarget as HTMLElement).style.textShadow = '0 0 8px #00d4ff';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.color = '#00d4ff66';
              (e.currentTarget as HTMLElement).style.textShadow = 'none';
            }}
            aria-label="close"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
