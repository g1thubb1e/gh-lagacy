const MOCK_ACHIEVEMENTS = [
  { id: '1', title: '첫 발걸음', desc: '첫 GitHub 레포지토리 생성', unlocked: true, date: '2023-03-15' },
  { id: '2', title: '별빛 수집가', desc: '받은 스타 100개 달성', unlocked: true, date: '2024-08-22' },
  { id: '3', title: '잔디 농부', desc: '연속 30일 커밋', unlocked: false, date: undefined },
  { id: '4', title: '오픈소스 항해사', desc: '외부 레포에 PR 머지', unlocked: false, date: undefined },
];

export default function AchievementTab() {
  const unlockedCount = MOCK_ACHIEVEMENTS.filter((a) => a.unlocked).length;

  return (
    <div className="px-8 py-6 overflow-auto h-full flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <span className="font-pixel-lg text-[13px] text-cyan-neon crt-glow-text-soft">
          // ACHIEVEMENTS
        </span>
        <span className="font-mono-code text-[11px] text-space-muted">
          ({unlockedCount}/{MOCK_ACHIEVEMENTS.length} unlocked)
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {MOCK_ACHIEVEMENTS.map((a) => (
          <div
            key={a.id}
            className="relative p-4 font-mono-code"
            style={{
              border: `1px solid ${a.unlocked ? 'rgba(0,212,255,0.4)' : 'rgba(80,90,110,0.35)'}`,
              background: a.unlocked ? 'rgba(0,212,255,0.04)' : 'rgba(255,255,255,0.015)',
              filter: a.unlocked ? 'none' : 'grayscale(1) opacity(0.45)',
            }}
          >
            <div className="font-pixel text-[10px] text-cyan-neon/60 mb-1">#{a.id}</div>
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
        // mock data — 추후 백엔드 연동
      </div>
    </div>
  );
}
