import { ACHIEVEMENTS, isUnlocked, getUnlockedAt } from '../../../../../utils/archievements';

function formatDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return undefined;
  }
}

export default function AchievementTab() {
  const entries = ACHIEVEMENTS.map((def, idx) => {
    const unlocked = isUnlocked(def.id);
    return {
      id: def.id,
      index: idx + 1,
      title: unlocked ? def.title : def.hiddenTitle,
      desc: unlocked ? def.desc : def.hiddenDesc,
      unlocked,
      date: formatDate(getUnlockedAt(def.id)),
    };
  });

  const unlockedCount = entries.filter((a) => a.unlocked).length;

  return (
    <div className="px-8 py-6 overflow-auto h-full flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <span className="font-pixel-lg text-[13px] text-cyan-neon crt-glow-text-soft">
          // ACHIEVEMENTS
        </span>
        <span className="font-mono-code text-[11px] text-space-muted">
          ({unlockedCount}/{entries.length} unlocked)
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {entries.map((a) => (
          <div
            key={a.id}
            className="relative p-4 font-mono-code"
            style={{
              border: `1px solid ${a.unlocked ? 'rgba(0,212,255,0.4)' : 'rgba(80,90,110,0.35)'}`,
              background: a.unlocked ? 'rgba(0,212,255,0.04)' : 'rgba(255,255,255,0.015)',
              filter: a.unlocked ? 'none' : 'grayscale(1) opacity(0.45)',
            }}
          >
            <div className="font-pixel text-[10px] text-cyan-neon/60 mb-1">
              #{String(a.index).padStart(2, '0')}
            </div>
            <div
              className="font-pixel-lg text-[12px] mb-1"
              style={{ color: a.unlocked ? 'var(--color-cyan-neon)' : '#5a7aaa' }}
            >
              {a.title}
            </div>
            <div className="text-[11px] text-space-muted leading-snug">{a.desc}</div>
            {a.unlocked && a.date && (
              <div className="text-[10px] text-cyan-neon/50 mt-2">{a.date}</div>
            )}
            {!a.unlocked && (
              <div className="absolute top-2 right-2 font-pixel text-[9px] text-space-muted/50">
                LOCKED
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="font-mono-code text-[10px] text-space-muted/35 text-center mt-auto pt-2">
        // session-based — 백엔드 연동 예정
      </div>
    </div>
  );
}