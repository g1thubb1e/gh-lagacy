type TabId = 'profile' | 'achievement' | 'help';

const TABS: { id: TabId; label: string }[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'achievement', label: 'Achievement' },
  { id: 'help', label: 'Help' },
];

interface BrowserChromeProps {
  active: TabId;
  setActive: (tab: TabId) => void;
  username: string;
  onClose: () => void;
}

export default function BrowserChrome({ active, setActive, username, onClose }: BrowserChromeProps) {
  const url = `https://githubble.site/${username}`;

  return (
    <div className="flex flex-col" style={{ background: '#080c1e' }}>
      {/* 탭 행 */}
      <div className="flex items-end h-[42px] px-3 gap-1">
        <div className="flex items-end gap-1 flex-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActive(t.id)}
              className={[
                'font-pixel-lg text-[12px] leading-none whitespace-nowrap',
                'px-4 pt-2.5 pb-2 rounded-t-md transition-colors duration-150',
                t.id === active
                  ? 'bg-cyan-neon text-space-bg font-bold'
                  : 'bg-transparent text-space-muted hover:text-cyan-neon/70',
              ].join(' ')}
              style={{ minWidth: '120px' }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* ESC / X 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 border border-cyan-neon/50 rounded px-2 py-1 font-pixel text-[11px] text-cyan-neon hover:bg-cyan-neon hover:text-space-bg transition-colors mb-1.5 shrink-0"
        >
          <span>[ESC]</span>
          <span className="font-mono-code text-[13px] leading-none">×</span>
        </button>
      </div>

      {/* 탭-콘텐츠 구분선 */}
      <div
        className="h-px"
        style={{
          background:
            'linear-gradient(to right, transparent, rgba(0,212,255,0.6) 15%, rgba(0,212,255,0.6) 85%, transparent)',
        }}
      />

      {/* 주소 바 */}
      <div
        className="flex items-center gap-3 px-3 py-1.5"
        style={{ borderBottom: '1px solid rgba(0,212,255,0.15)' }}
      >
        {/* 내비게이션 아이콘 (장식) */}
        <div className="flex items-center gap-1.5 font-mono-code text-[12px] text-space-muted/40 select-none">
          <span>←</span>
          <span>→</span>
          <span>↻</span>
        </div>

        {/* URL 필 */}
        <div
          className="flex-1 flex items-center gap-2 px-3 py-1 rounded-sm"
          style={{
            background: 'rgba(0,212,255,0.04)',
            border: '1px solid rgba(0,212,255,0.22)',
          }}
        >
          {/* 자물쇠 아이콘 */}
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-cyan-neon shrink-0"
          >
            <rect x="2" y="4.5" width="6" height="4" />
            <path d="M3.5 4.5 V3 a1.5 1.5 0 0 1 3 0 V4.5" />
          </svg>
          <span className="font-mono-code text-[11px] text-cyan-neon/90 crt-glow-text-soft truncate">
            {url}
          </span>
          <span className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-neon crt-blink-soft shrink-0" />
        </div>
      </div>
    </div>
  );
}
