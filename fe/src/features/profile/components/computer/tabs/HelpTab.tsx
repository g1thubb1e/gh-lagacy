const CONTROLS = [
  { key: '[ W A S D ]', desc: '이동' },
  { key: '[ E ]', desc: '상호작용 (오브젝트에 다가가 진입 영역에서 누름)' },
  { key: '[ V ]', desc: '시점 전환 (overhead / shoulder)' },
  { key: '[ ESC ]', desc: '현재 화면 나가기' },
];

const OBJECTS = [
  { name: '망원경', desc: '우주 씬으로 진입 — 다른 우주 비행사들의 레포지토리 탐색' },
  { name: '별', desc: '가장 인기있는 레포지토리 정보 확인' },
  { name: '보드', desc: '내 레포지토리 목록 확인' },
  { name: '컴퓨터', desc: '프로필 / 도전과제 / 도움말 (현재 화면)' },
  { name: '잔디', desc: 'GitHub 기여 활동' },
];

const TIPS = [
  '진입 영역에 들어가면 [E] 키 힌트가 표시됩니다',
  '시점은 [V] 키로 위에서 보기 / 어깨너머 보기 전환',
  '모든 closeup 화면은 [ESC]로 나갈 수 있습니다',
];

export default function HelpTab() {
  return (
    <div className="px-8 py-6 overflow-auto h-full" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* CONTROLS */}
      <section>
        <div className="font-pixel-lg text-[13px] text-cyan-neon mb-3 crt-glow-text-soft">
          // CONTROLS
        </div>
        <div style={{ border: '1px solid rgba(0,212,255,0.25)' }}>
          {CONTROLS.map(({ key, desc }, i) => (
            <div
              key={key}
              className="flex items-center gap-4 px-4 py-2.5"
              style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(0,212,255,0.12)' }}
            >
              <div
                className="font-pixel text-[11px] text-cyan-neon shrink-0"
                style={{
                  minWidth: '160px',
                  padding: '2px 8px',
                  background: 'rgba(0,212,255,0.08)',
                  border: '1px solid rgba(0,212,255,0.35)',
                }}
              >
                {key}
              </div>
              <div className="font-mono-code text-[12px] text-space-text">{desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTABLE OBJECTS */}
      <section>
        <div className="font-pixel-lg text-[13px] text-cyan-neon mb-2 crt-glow-text-soft">
          // INTERACTABLE OBJECTS
        </div>
        <p className="font-mono-code text-[11px] text-space-muted mb-3">
          우주선의 각 물체와 상호작용해보세요!
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {OBJECTS.map(({ name, desc }) => (
            <div key={name} className="flex items-start gap-3 font-mono-code text-[12px]">
              <span className="text-cyan-neon/80 select-none shrink-0 mt-px">{'>'}</span>
              <span className="text-cyan-neon shrink-0" style={{ minWidth: '56px' }}>{name}</span>
              <span className="text-space-muted leading-snug">{desc}</span>
            </div>
          ))}
        </div>
      </section>

      {/* TIPS */}
      <section>
        <div className="font-pixel-lg text-[13px] text-cyan-neon mb-2 crt-glow-text-soft">
          // TIPS
        </div>
        <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {TIPS.map((tip, i) => (
            <li key={i} className="flex items-start gap-2 font-mono-code text-[12px] text-space-muted">
              <span className="text-cyan-neon/50 select-none shrink-0">-</span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
