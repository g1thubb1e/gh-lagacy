import { useMemo } from 'react';
import type { LogbookSpread } from './LogbookTypes';

// Frontispiece & Title
export function FrontispieceSheet() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center" style={{ color: '#3a2f22' }}>
      <div className="font-mono text-[10px] tracking-[0.32em] opacity-60">EX LIBRIS</div>

      <div className="mt-6 w-16 h-px" style={{ background: 'rgba(80,55,30,.4)' }} />
      <div className="mt-4 font-mono text-[10px] tracking-[0.22em] opacity-50">— OBSERVATORY MOTTO</div>
      <svg className="mt-10" width="80" height="80" viewBox="0 0 80 80" fill="none" stroke="#5c4022" strokeWidth="1">
        <circle cx="40" cy="40" r="22" />
        <ellipse cx="40" cy="40" rx="34" ry="10" />
        <circle cx="40" cy="40" r="3" fill="#5c4022" />
        <circle cx="14" cy="40" r="1.5" fill="#5c4022" />
        <circle cx="66" cy="40" r="2" fill="#5c4022" />
      </svg>
    </div>
  );
}

export function TitleSheet() {
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <div className="font-mono text-[10px] tracking-[0.32em] opacity-60">VOLUME I · 2026</div>
      <h1 className="mt-3 font-serif text-[40px] leading-[1.05] tracking-tight">항해 기록부</h1>
      <div className="mt-1 font-sans text-[12px] tracking-[0.28em] opacity-70">THE OBSERVER&apos;S LOGBOOK</div>
      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 font-serif text-[13px]">
        <Entry n="01" title="개요" sub="시스템·핵·궤도" />
        <Entry n="02" title="기여 지층" sub="52주 컨트리뷰션" />
        <Entry n="03" title="항해 일지" sub="최근 커밋·이슈·PR" />
        <Entry n="04" title="다음 항로" sub="제언과 좌표" />
      </div>
      <div className="mt-auto pt-6 border-t border-[rgba(80,55,30,.25)] flex items-end justify-between">
        <div>
          <div className="font-mono text-[9px] tracking-[0.22em] opacity-60">KEPT BY</div>
          <div className="font-serif italic text-[18px]">Captain of Githubble</div>
        </div>
        <div className="relative w-[64px] h-[64px] grid place-items-center">
          <div className="absolute inset-0 rounded-full" style={{
            background: 'radial-gradient(circle at 35% 35%, oklch(0.55 0.18 28), oklch(0.32 0.16 25))',
            boxShadow: 'inset 0 0 12px rgba(0,0,0,.45), 0 4px 10px -4px rgba(0,0,0,.4)'
          }} />
          <span className="relative font-serif text-[18px]" style={{ color: 'rgba(255,235,210,.85)' }}>G</span>
        </div>
      </div>
    </div>
  );
}

function Entry({ n, title, sub }: { n: string, title: string, sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="font-mono text-[10px] mt-1 opacity-50">{n}</span>
      <div>
        <div>{title}</div>
        <div className="font-mono text-[9.5px] tracking-[0.12em] opacity-50 mt-0.5">{sub.toUpperCase()}</div>
      </div>
    </div>
  );
}

export function OverviewLeftSheet() {
  const stats = [
    { k: 'STARS', v: '128,402', d: 'observed' },
    { k: 'COMMITS', v: '3,420', d: 'this volume' },
    { k: 'PULL REQUESTS', v: '212', d: 'merged' },
    { k: 'OPEN ISSUES', v: '37', d: 'unresolved' },
  ];
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="I" title="시스템 개요" sub="System Overview" />
      <p className="font-serif text-[14px] leading-[1.7] mt-4 max-w-[320px]" style={{ color: '#3a3023' }}>
        본 권은 <i>vercel/next.js</i> 항성계를 중심으로 한 26주간의 관측 기록이다.
        핵의 광도는 안정적이며, 고리에는 새로운 지층이 두 차례 누적되었다.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4">
        {stats.map(s => (
          <div key={s.k} className="pl-3 border-l border-[rgba(80,55,30,.35)]">
            <div className="font-mono text-[9.5px] tracking-[0.22em] opacity-55">{s.k}</div>
            <div className="font-serif text-[28px] leading-none mt-1">{s.v}</div>
            <div className="font-mono text-[9.5px] tracking-[0.12em] opacity-45 mt-1">{s.d.toUpperCase()}</div>
          </div>
        ))}
      </div>
      <div className="mt-auto">
        <div className="font-mono text-[9.5px] tracking-[0.22em] opacity-55 mb-2">CORE COMPOSITION</div>
        <LangBar data={[
          { n: 'TypeScript', pct: 62, c: 'oklch(0.55 0.14 250)' },
          { n: 'JavaScript', pct: 18, c: 'oklch(0.74 0.14 90)' },
          { n: 'MDX', pct: 9, c: 'oklch(0.62 0.14 30)' },
          { n: 'CSS', pct: 7, c: 'oklch(0.62 0.10 330)' },
          { n: 'Other', pct: 4, c: 'oklch(0.55 0.02 240)' },
        ]} />
      </div>
    </div>
  );
}

export function OverviewRightSheet() {
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="—" title="궤도 도해" sub="Orbital Diagram" align="right" />
      <div className="relative flex-1 grid place-items-center">
        <svg viewBox="0 0 300 300" className="w-[280px] h-[280px]">
          <defs>
            <pattern id="hatch" patternUnits="userSpaceOnUse" width="4" height="4" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="4" stroke="rgba(80,55,30,.35)" strokeWidth=".6" />
            </pattern>
          </defs>
          {[55, 90, 125].map((r, i) => (
            <ellipse key={i} cx="150" cy="150" rx={r} ry={r * 0.34} fill="none" stroke="rgba(80,55,30,.4)" strokeWidth=".8" strokeDasharray={i === 1 ? '2 3' : ''} />
          ))}
          <circle cx="150" cy="150" r="18" fill="url(#hatch)" stroke="#5c4022" strokeWidth="1" />
          <circle cx="150" cy="150" r="3" fill="#5c4022" />
          <g>
            <circle cx="205" cy="150" r="3" fill="#5c4022" />
            <text x="212" y="153" fontFamily="serif" fontSize="10" fill="#3a2f22">core · stars</text>
          </g>
          <g>
            <circle cx="60" cy="130" r="2" fill="#5c4022" />
            <text x="20" y="120" fontFamily="monospace" fontSize="8" fill="#3a2f22">PR · α</text>
          </g>
          <g>
            <circle cx="240" cy="170" r="2" fill="#5c4022" />
            <text x="220" y="190" fontFamily="monospace" fontSize="8" fill="#3a2f22">ISSUE · ε</text>
          </g>
          <path d="M 150 130 Q 170 70 230 60" fill="none" stroke="#5c4022" strokeWidth=".6" strokeDasharray="2 2" />
          <text x="235" y="58" fontFamily="serif" fontStyle="italic" fontSize="11" fill="#3a2f22">고리의 두께</text>
          <text x="235" y="72" fontFamily="monospace" fontSize="7.5" fill="rgba(60,40,15,.7)">≈ 3,420 commits</text>
        </svg>
      </div>
      <div className="mt-2 font-serif italic text-[12.5px] leading-[1.6] max-w-[300px] ml-auto text-right" style={{ color: '#3a3023' }}>
        “핵에 가까울수록 별들이 조밀하고, 외곽에는 미해결의 붉은 소행성이 흩어진다.”
      </div>
    </div>
  );
}

export function ContribLeftSheet() {
  const cells = useMemo(() => {
    let s = 7;
    return Array.from({ length: 7 * 26 }, () => {
      s = (s * 9301 + 49297) % 233280;
      const v = s / 233280;
      return v < 0.18 ? 0 : v < 0.45 ? 1 : v < 0.72 ? 2 : v < 0.92 ? 3 : 4;
    });
  }, []);
  const colors = ['rgba(80,55,30,.10)', '#caa97a', '#a87a3d', '#7b4b1d', '#4a2a0d'];
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="II" title="기여 지층" sub="Contribution Stratum · 26 weeks" />
      <div className="mt-5 flex gap-1.5">
        <div className="flex flex-col gap-1.5 mt-3 font-mono text-[8px] opacity-50">
          {['M', '', 'W', '', 'F', ''].map((d, i) => (<span key={i} className="h-[11px] leading-[11px]">{d}</span>))}
        </div>
        <div>
          <div className="font-mono text-[8px] opacity-50 mb-1 grid grid-cols-[repeat(26,11px)] gap-1.5">
            {Array.from({ length: 26 }).map((_, i) => (<span key={i} className="text-center" style={{ visibility: i % 4 === 0 ? 'visible' : 'hidden' }}>W{i + 1}</span>))}
          </div>
          <div className="grid grid-cols-[repeat(26,11px)] grid-rows-[repeat(7,11px)] gap-1.5">
            {Array.from({ length: 7 * 26 }).map((_, i) => {
              const col = i % 26; const row = Math.floor(i / 26);
              const idx = col * 7 + row;
              return <span key={i} className="logbook-cell" style={{ background: colors[cells[idx]] }} />;
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 font-mono text-[9px] opacity-60">
        <span>LESS</span>
        {colors.map((c, i) => (<span key={i} className="logbook-cell" style={{ background: c }} />))}
        <span>MORE</span>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-4">
        <Stat label="LONGEST STREAK" value="41 days" />
        <Stat label="BEST DAY" value="Thu · Mar 12" />
        <Stat label="DAILY AVG" value="9.4 commits" />
      </div>
    </div>
  );
}

export function ContribRightSheet() {
  const pts = useMemo(() => {
    let s = 42;
    return Array.from({ length: 48 }, (_, i) => {
      s = (s * 9301 + 49297) % 233280;
      const y = 30 + (s / 233280) * 40 + Math.sin(i / 3) * 8;
      return [i * (280 / 47) + 10, 80 - y * 0.6];
    });
  }, []);
  const d = 'M ' + pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join(' L ');
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="—" title="활동 곡선" sub="Activity Curve" align="right" />
      <div className="mt-5 rounded-md p-4" style={{ background: 'rgba(120,80,40,.06)', border: '1px solid rgba(80,55,30,.18)' }}>
        <div className="font-mono text-[9.5px] tracking-[0.22em] opacity-55 mb-2">COMMITS · LAST 48 WEEKS</div>
        <svg viewBox="0 0 300 90" className="w-full h-[100px]">
          <path d={d + ' L 290 90 L 10 90 Z'} fill="rgba(120,80,40,.18)" />
          <path d={d} fill="none" stroke="#5c4022" strokeWidth="1.4"
            style={{ strokeDasharray: 1000, strokeDashoffset: 1000, animation: 'draw 2.2s ease-out .2s forwards' }} />
          {pts.filter((_, i) => i % 6 === 0).map((p, i) => (<circle key={i} cx={p[0]} cy={p[1]} r="1.6" fill="#5c4022" />))}
        </svg>
      </div>
      <div className="mt-6">
        <div className="font-mono text-[9.5px] tracking-[0.22em] opacity-55 mb-3">TOP REPOSITORIES</div>
        <ul className="flex flex-col gap-2 font-serif text-[13.5px]">
          {[
            ['vercel/next.js', 1842, 'TS'],
            ['shadcn-ui/ui', 1102, 'TS'],
            ['rauchg/blog', 612, 'JS'],
            ['t3-oss/create-t3-app', 348, 'TS'],
          ].map(([n, c, l]) => (
            <li key={n as string} className="flex items-baseline gap-3 border-b border-dashed border-[rgba(80,55,30,.25)] pb-1.5">
              <span className="font-mono text-[9.5px] opacity-50 w-7">{l as string}</span>
              <span className="flex-1">{n as string}</span>
              <span className="font-mono text-[10.5px] opacity-65">{(c as number).toLocaleString()} ✦</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function VoyageLeftSheet() {
  const entries = [
    { d: '2026·05·09', t: 'feat(observatory): warp drive 안정화', tag: 'COMMIT', meta: '4b2a1c' },
    { d: '2026·05·08', t: 'fix(planet): 핵 광도 보정', tag: 'COMMIT', meta: '9d013a' },
    { d: '2026·05·07', t: 'feat(minimap): 레이더 sweep 60fps', tag: 'PR · #1402', meta: 'merged' },
    { d: '2026·05·05', t: '붉은 소행성 #389: bloom intensity 과다', tag: 'ISSUE', meta: 'severity·med' },
    { d: '2026·05·02', t: 'feat(card): 카드 펼침 모션', tag: 'COMMIT', meta: '1c44e7' },
  ];
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="III" title="항해 일지" sub="Voyage Log" />
      <ul className="mt-5 flex flex-col gap-3">
        {entries.map((e, i) => (
          <li key={i} className="grid grid-cols-[78px_1fr_auto] items-start gap-3 pb-2.5 border-b border-dashed border-[rgba(80,55,30,.25)]">
            <span className="font-mono text-[9.5px] opacity-55 mt-1">{e.d}</span>
            <div>
              <div className="font-serif text-[14px] leading-snug">{e.t}</div>
              <div className="font-mono text-[9px] opacity-50 mt-0.5 tracking-[0.12em]">{e.tag} · {e.meta}</div>
            </div>
            <span className="mt-1 font-serif italic text-[11.5px] opacity-50">— C.</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VoyageRightSheet() {
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="—" title="기항지 명부" sub="Ports of Call · Active PRs" align="right" />
      <ul className="mt-5 flex flex-col gap-3">
        {[
          ['#1421', 'feat(agent): 통신 위상 동기화', 'astro_coder', 'REVIEW'],
          ['#1418', 'perf(stars): warp 인스턴싱 최적화', 'nebula', 'OPEN'],
          ['#1414', 'chore(types): RepoData 정리', 'dev_star', 'OPEN'],
          ['#1407', 'fix(card): 데드존 클릭 처리', 'user1', 'REVIEW'],
        ].map(([id, t, a, s]) => (
          <li key={id as string} className="rounded-md p-3" style={{ background: 'rgba(120,80,40,.05)', border: '1px solid rgba(80,55,30,.18)' }}>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[9.5px] tracking-[0.12em]" style={{ color: s === 'REVIEW' ? '#8a5a18' : '#2f5c1b' }}>{s as string}</span>
              <span className="font-mono text-[9.5px] opacity-50">{id as string}</span>
            </div>
            <div className="font-serif text-[13.5px] mt-1">{t as string}</div>
            <div className="font-mono text-[9px] opacity-50 mt-0.5">@{a as string}</div>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-3 border-t border-[rgba(80,55,30,.25)] font-mono text-[9.5px] tracking-[0.18em] opacity-55 flex items-center justify-between">
        <span>FOLIO III-B</span>
        <span>—— ✦ ——</span>
        <span>NEXT · CHARTS</span>
      </div>
    </div>
  );
}

export function ClosingLeftSheet() {
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="IV" title="다음 항로" sub="Charts Ahead" />
      <ul className="mt-5 flex flex-col gap-3 font-serif text-[14px]" style={{ color: '#3a3023' }}>
        {[
          ['α', '소행성대 정리 — open PR 4건 우선 머지'],
          ['β', '붉은 소행성 정밀 관측 — severity:high 3건'],
          ['γ', '인접 항성계 답사 — turbopack/swc 동기 궤도'],
          ['δ', '기록부 II권 인쇄 준비 — 8월 만조 이전'],
        ].map(([k, v]) => (
          <li key={k} className="flex items-baseline gap-3">
            <span className="font-mono text-[10px] opacity-55 w-4">{k}</span>
            <span>{v}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ClosingRightSheet() {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center" style={{ color: '#2a2418' }}>
      <div className="font-mono text-[10px] tracking-[0.32em] opacity-55">EXPLICIT</div>
      <div className="mt-4 font-serif text-[34px] leading-tight">— 끝 —</div>
      <div className="mt-2 font-sans text-[11px] tracking-[0.28em] opacity-55">END OF VOLUME I</div>
      <div className="mt-8 w-24 h-px" style={{ background: 'rgba(80,55,30,.4)' }} />
      <div className="mt-8 flex flex-col items-center gap-1">
        <div className="font-mono text-[9.5px] tracking-[0.2em] opacity-55">SIGNED</div>
        <div className="font-serif italic text-[22px] tracking-tight" style={{ color: '#3a2a18' }}>Captain</div>
      </div>
      <div className="mt-10 grid grid-cols-3 gap-4 font-mono text-[9px] tracking-[0.18em] opacity-50">
        <span>52W</span><span>·</span><span>2026</span>
      </div>
    </div>
  );
}

function ChapterHead({ n, title, sub, align = 'left' }: { n: string, title: string, sub: string, align?: 'left' | 'right' }) {
  return (
    <div className={`flex items-baseline gap-3 ${align === 'right' ? 'justify-end' : ''}`}>
      <span className="font-serif text-[44px] leading-none opacity-30 italic">{n}</span>
      <div className={align === 'right' ? 'text-right' : ''}>
        <div className="font-serif text-[20px] leading-none">{title}</div>
        <div className="font-mono text-[9.5px] tracking-[0.22em] opacity-55 mt-1">{sub.toUpperCase()}</div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string, value: string }) {
  return (
    <div>
      <div className="font-mono text-[9px] tracking-[0.22em] opacity-55">{label}</div>
      <div className="font-serif text-[18px] leading-tight mt-1">{value}</div>
    </div>
  );
}

function LangBar({ data }: { data: { n: string, pct: number, c: string }[] }) {
  return (
    <div>
      <div className="flex h-[8px] rounded-sm overflow-hidden" style={{ background: 'rgba(80,55,30,.1)' }}>
        {data.map(l => (<div key={l.n} style={{ width: l.pct + '%', background: l.c }} />))}
      </div>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-1 mt-2 font-mono text-[9.5px] tracking-[0.06em]">
        {data.map(l => (
          <li key={l.n} className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-sm" style={{ background: l.c }} />
            <span className="opacity-75">{l.n}</span>
            <span className="ml-auto opacity-55">{l.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DiagramLeftSheet() {
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="V" title="구조 도해" sub="Structural Diagram" />
      <p className="font-serif text-[14px] leading-[1.7] mt-4 max-w-[320px]" style={{ color: '#3a3023' }}>
        이 페이지는 시스템의 아키텍처와 구성 요소 간의 상호작용을 나타내는 도해를 기록한다.
      </p>
      <div className="mt-8">
        <div className="font-mono text-[9.5px] tracking-[0.22em] opacity-55 mb-2">DIAGRAM DATA</div>
        <p className="font-serif text-[13px] leading-relaxed opacity-80 italic">
          우측 페이지에서 상세 도해를 확인할 수 있습니다.
        </p>
      </div>
    </div>
  );
}

export function DiagramRightSheet({ diagram }: { diagram: string }) {
  return (
    <div className="h-full flex flex-col" style={{ color: '#2a2418' }}>
      <ChapterHead n="—" title="도해 원본" sub="Raw Diagram" align="right" />
      <div className="mt-5 flex-1 bg-[rgba(120,80,40,.05)] rounded-md p-4 overflow-auto border border-[rgba(80,55,30,.18)]">
        <pre className="font-mono text-[10px] leading-[1.4] whitespace-pre-wrap opacity-80" style={{ color: '#3a3023' }}>
          {diagram}
        </pre>
      </div>
    </div>
  );
}

export const getLogbookSpreads = (diagram: string | null): LogbookSpread[] => {
  const baseSpreads: LogbookSpread[] = [
    {
      id: 'frontispiece',
      L: <FrontispieceSheet />,
      R: <TitleSheet />,
      name: 'frontispiece',
    },
    {
      id: 'overview',
      L: <OverviewLeftSheet />,
      R: <OverviewRightSheet />,
      name: 'overview',
    },
    {
      id: 'contributions',
      L: <ContribLeftSheet />,
      R: <ContribRightSheet />,
      name: 'contributions',
    },
    {
      id: 'voyage',
      L: <VoyageLeftSheet />,
      R: <VoyageRightSheet />,
      name: 'voyage',
    },
  ];

  if (diagram) {
    baseSpreads.push({
      id: 'diagram',
      L: <DiagramLeftSheet />,
      R: <DiagramRightSheet diagram={diagram} />,
      name: 'diagram',
    });
  }

  baseSpreads.push({
    id: 'closing',
    L: <ClosingLeftSheet />,
    R: <ClosingRightSheet />,
    name: 'closing',
  });

  return baseSpreads;
};

export const defaultLogbookSpreads: LogbookSpread[] = getLogbookSpreads(null);
