
// ==========================================
// Types
// ==========================================

export interface CodexCoverProps {
  owner: string;
  name: string;
  description: string;
}

export interface CodexStarGraphProps {
  totalStars: string;
  delta: string;
  points: number[];
  milestones: { label: string; date: string; val: string }[];
}

export interface CodexTechStackProps {
  languages: { name: string; pct: number; color: string }[];
  dependencies: { name: string; ver: string }[];
}

export interface CodexActivityProps {
  lastCommit: string;
  lastPush: string;
  commits90: string;
  freq: string;
  churn: { add: string; addPct: number; del: string; delPct: number };
  heatmap: number[]; // 182 values (0 to 1)
}

export interface CodexContributorsProps {
  total: number;
  active: number;
  list: { name: string; hue: number; cnt: number; rank: string; pct: number }[];
}

export interface CodexIssuesPrsProps {
  openIss: number;
  closedIss: number;
  issRate: string;
  openPr: number;
  mergePr: number;
  draftPr: number;
  recentIss: { id: string; title: string; time: string; status: 'open' | 'closed' }[];
  recentPr: { id: string; title: string; meta: string; status: 'open' | 'merged' | 'draft' }[];
}

export interface CodexGitDiagramProps {
  // Can be expanded later if git diagram needs to be dynamic.
  // For now, it will render the static SVG as a placeholder.
}

export interface CodexBackCoverProps {
  owner: string;
  name: string;
}

// ==========================================
// Page Header Component
// ==========================================
function PageHeader({ title, num }: { title: string; num: string }) {
  return (
    <div className="page-head">
      <span className="pg-title">{title}</span>
      <span className="pg-num">{num}</span>
    </div>
  );
}

// ==========================================
// Page Components
// ==========================================

export function CodexCoverPage({ owner, name, description }: CodexCoverProps) {
  return (
    <div className="h-full">
      <PageHeader title="CODEX" num="표지" />
      <div className="flex flex-col justify-center items-start h-[calc(100%-60px)] pr-2">
        <div className="font-mono-jb text-[10px] tracking-[0.3em] text-(--ink-accent) mb-4">행성 관측 기록 · LOGBOOK</div>
        <h3 className="text-2xl font-light mb-3 leading-snug break-all font-display">
          <span className="text-(--ink-quiet)">{owner}</span> /<br />
          <span className="font-semibold text-(--ink)">{name}</span>
        </h3>
        <div className="text-[12.5px] text-(--ink-soft) leading-relaxed mb-6 font-sans">{description}</div>
        <div className="font-mono-jb text-[10px] text-(--ink-quiet) tracking-[0.12em] leading-loose">
          Ⅰ &nbsp; 별 그래프<br />
          Ⅱ &nbsp; 기술 스택<br />
          Ⅲ &nbsp; 활동성 지표<br />
          Ⅳ &nbsp; 기여자<br />
          Ⅴ &nbsp; 이슈 · PR<br />
          Ⅵ &nbsp; 깃 다이어그램
        </div>
      </div>
    </div>
  );
}

export function CodexStarGraphPage({ totalStars, delta, points, milestones }: CodexStarGraphProps) {
  // Map 24 points to SVG coordinates (x: 14 to 406, y: 80 to 12)
  // Assuming points are normalized 0-1 or actual values to map. Here we'll use them as Y coordinates directly for simplicity,
  // but a real implementation would map the data domain to the SVG range.
  const w = 406 - 14;
  const step = w / 23;
  const pathData = points.map((p, i) => `${14 + i * step} ${p}`).join(' L');
  const areaData = `M14 80 L${pathData} L406 80 Z`;
  const lineData = `M${pathData}`;

  return (
    <div className="h-full">
      <PageHeader title="Ⅰ · 별 그래프" num="01" />
      <h3 className="font-display">인력의 추이<span className="quiet font-mono-jb">stargazers · 24M</span></h3>
      <div className="hero-figure">
        <div><div className="num font-mono-jb">{totalStars}</div></div>
        <div className="unit font-mono-jb">TOTAL STARS</div>
        <div className="delta font-mono-jb">{delta}</div>
      </div>
      <svg className="spark-svg" viewBox="0 0 420 92" preserveAspectRatio="none">
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.78 0.14 220)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="oklch(0.78 0.14 220)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line className="grid-line" x1="14" y1="29.0" x2="406" y2="29.0" />
        <line className="grid-line" x1="14" y1="46.0" x2="406" y2="46.0" />
        <line className="grid-line" x1="14" y1="63.0" x2="406" y2="63.0" />
        <path className="area" d={areaData} />
        <path className="line" d={lineData} />
        <line className="marker-line" x1="406" y1="12" x2="406" y2="80" />
        <circle className="marker" cx="406" cy="points[points.length-1] || 12" r="3.5" />
      </svg>
      <div className="axis-row font-mono-jb"><span>24M AGO</span><span>12M</span><span>NOW</span></div>
      <div className="milestone-list">
        {milestones.map((m, i) => (
          <div key={i} className="ms-row">
            <div className="ms-dot"></div>
            <div className="ms-date font-mono-jb">{m.date}</div>
            <div className="ms-label font-sans">{m.label}</div>
            <div className="ms-val font-mono-jb">{m.val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CodexTechStackPage({ languages, dependencies }: CodexTechStackProps) {
  const primaryLang = languages[0];

  // Create dash arrays for donut
  let offset = 0;
  const segments = languages.map(lang => {
    const val = lang.pct;
    const len = (val / 100) * 314.159; // 2 * PI * 50
    const dashArray = `${len} ${314.159}`;
    const dashOffset = -offset;
    offset += len;
    return { ...lang, dashArray, dashOffset };
  });

  return (
    <div className="h-full">
      <PageHeader title="Ⅱ · 기술 스택" num="02" />
      <h3 className="font-display">이 행성의 구성<span className="quiet font-mono-jb">언어 · 의존성</span></h3>
      <div className="donut-wrap">
        <svg className="donut-svg" viewBox="0 0 130 130">
          <circle className="ring-bg" cx="65" cy="65" r="50" />
          {segments.map((s, i) => (
            <circle key={i} className="ring-seg" cx="65" cy="65" r="50" stroke={s.color} strokeDasharray={s.dashArray} strokeDashoffset={s.dashOffset} />
          ))}
          <text className="donut-center top font-mono-jb" x="65" y="56">PRIMARY</text>
          <text className="donut-center big font-display" x="65" y="74">{primaryLang?.name}</text>
          <text className="donut-center top font-mono-jb" x="65" y="88" style={{ fill: 'var(--accent)' }}>{primaryLang?.pct}%</text>
        </svg>
        <div className="donut-legend">
          {languages.slice(0, 3).map((l, i) => (
            <div key={i} className="lg-row">
              <span className="sw" style={{ background: l.color }}></span>
              <span className="lg-name font-sans">{l.name}</span>
              <span className="lg-pct font-mono-jb">{l.pct}%</span>
            </div>
          ))}
        </div>
      </div>
      <div className="dep-section">
        <div className="dep-label font-mono-jb">주요 의존성</div>
        <div className="dep-grid">
          {dependencies.map(d => (
            <div key={d.name} className="dep-pill font-mono-jb"><span>{d.name}</span><span className="dep-ver">{d.ver}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CodexActivityPage({ lastCommit, lastPush, commits90, freq, churn, heatmap }: CodexActivityProps) {
  return (
    <div className="h-full">
      <PageHeader title="Ⅲ · 활동성 지표" num="03" />
      <h3 className="font-display">심장박동<span className="quiet font-mono-jb">commits · churn</span></h3>
      <div className="meta-grid">
        <div className="meta-cell"><div className="mc-k font-mono-jb">LAST COMMIT</div><div className="mc-v font-mono-jb"><span className="mc-mono">{lastCommit}</span></div></div>
        <div className="meta-cell"><div className="mc-k font-mono-jb">LAST PUSH</div><div className="mc-v font-mono-jb"><span className="mc-mono">{lastPush}</span></div></div>
        <div className="meta-cell"><div className="mc-k font-mono-jb">최근 90일 커밋</div><div className="mc-v font-mono-jb"><span className="mc-mono">{commits90}</span></div></div>
        <div className="meta-cell"><div className="mc-k font-mono-jb">월평균 빈도</div><div className="mc-v font-mono-jb"><span className="mc-mono">{freq}</span></div></div>
      </div>
      <div className="font-mono-jb text-[9px] tracking-[0.18em] text-(--text-muted) mb-[6px]">코드 변경량 · 30일</div>
      <div className="flex flex-col gap-[5px] mb-[10px]">
        <div className="churn-row font-mono-jb">
          <span className="ch-add-num w-[18px] text-center">+</span>
          <span className="ch-bar"><span className="ch-add" style={{ width: `${churn.addPct}%` }}></span></span>
          <span className="ch-add-num w-[62px] text-right">{churn.add}</span>
        </div>
        <div className="churn-row font-mono-jb">
          <span className="ch-del-num w-[18px] text-center">−</span>
          <span className="ch-bar"><span className="ch-del" style={{ width: `${churn.delPct}%` }}></span></span>
          <span className="ch-del-num w-[62px] text-right">{churn.del}</span>
        </div>
      </div>
      <div className="font-mono-jb text-[9px] tracking-[0.18em] text-(--text-muted) mb-[6px]">26주 커밋 빈도</div>
      <div className="heatmap">
        {heatmap.slice(0, 182).map((v, i) => {
          const lvl = v < 0.4 ? '' : v < 0.65 ? 'l1' : v < 0.82 ? 'l2' : v < 0.94 ? 'l3' : 'l4';
          return <div key={i} className={`cell ${lvl}`}></div>;
        })}
      </div>
    </div>
  );
}

export function CodexContributorsPage({ total, active, list }: CodexContributorsProps) {
  return (
    <div className="h-full">
      <PageHeader title="Ⅳ · 기여자" num="04" />
      <h3 className="font-display">궤도 위의 사람들<span className="quiet font-mono-jb">commits / contributor</span></h3>
      <div className="contrib-list-v2">
        {list.map(c => (
          <div key={c.name} className="contrib-card">
            <div className="cc-top">
              <div className="cc-avt font-mono-jb" style={{ background: `linear-gradient(135deg, oklch(0.55 0.15 ${c.hue}), oklch(0.32 0.1 ${c.hue}))` }}>
                {c.name.substring(0, 2).toUpperCase()}
              </div>
              <div className="cc-name font-sans">{c.name}</div>
              <div className="cc-rank font-mono-jb">{c.rank}</div>
              <div className="cc-cnt font-mono-jb">{c.cnt}</div>
            </div>
            <div className="cc-bar"><div style={{ width: `${c.pct}%` }}></div></div>
          </div>
        ))}
      </div>
      <div className="font-mono-jb text-[9.5px] tracking-[0.15em] text-(--text-muted) mt-4 flex justify-between">
        <span>총 {total}명의 항해자</span>
        <span>최근 30일 활동 {active}/{total}</span>
      </div>
    </div>
  );
}

export function CodexIssuesPrsPage({ openIss, closedIss, issRate, openPr, mergePr, draftPr, recentIss, recentPr }: CodexIssuesPrsProps) {
  return (
    <div className="h-full">
      <PageHeader title="Ⅴ · 이슈 · PR" num="05" />
      <h3 className="font-display">대기 중인 신호<span className="quiet font-mono-jb">open queue</span></h3>
      <div className="ipr-split font-mono-jb">
        <div className="ipr-cell">
          <div className="ipr-k">OPEN ISSUES</div>
          <div className="ipr-v">{openIss}</div>
          <div className="ipr-d"><span>닫힘 {closedIss}</span><span className="ipr-pos">처리율 {issRate}</span></div>
        </div>
        <div className="ipr-cell">
          <div className="ipr-k">OPEN PRS</div>
          <div className="ipr-v">{openPr}</div>
          <div className="ipr-d"><span className="ipr-pos">머지 {mergePr}</span><span>드래프트 {draftPr}</span></div>
        </div>
      </div>
      <div className="font-mono-jb text-[9px] tracking-[0.18em] text-(--text-muted) mb-[6px]">최근 이슈</div>
      <div className="ipr-list mb-[10px]">
        {recentIss.map(iss => (
          <div key={iss.id} className="ipr-row font-sans">
            <div className={`ipr-icon ${iss.status === 'open' ? 'iss-open' : 'iss-closed'}`}>{iss.status === 'open' ? '○' : '✓'}</div>
            <div className="ipr-no font-mono-jb">{iss.id}</div>
            <div className="ipr-t">{iss.title}</div>
            <div className="ipr-meta font-mono-jb">{iss.time}</div>
          </div>
        ))}
      </div>
      <div className="font-mono-jb text-[9px] tracking-[0.18em] text-(--text-muted) mb-[6px]">최근 PR</div>
      <div className="ipr-list">
        {recentPr.map(pr => (
          <div key={pr.id} className="ipr-row font-sans">
            <div className={`ipr-icon ${pr.status === 'open' ? 'pr-open' : pr.status === 'merged' ? 'pr-merged' : 'pr-draft'}`}>
              {pr.status === 'open' ? '◔' : pr.status === 'merged' ? '◉' : '◌'}
            </div>
            <div className="ipr-no font-mono-jb">{pr.id}</div>
            <div className="ipr-t">{pr.title}</div>
            <div className="ipr-meta font-mono-jb">{pr.meta}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CodexGitDiagramPage({ }: CodexGitDiagramProps) {
  return (
    <div className="h-full">
      <PageHeader title="Ⅵ · 깃 다이어그램" num="06" />
      <h3 className="font-display">분기와 합류<span className="quiet font-mono-jb">last 8 commits</span></h3>
      {/* For now, just render the static SVG as a placeholder for visual presentation */}
      <svg className="git-svg h-[260px]" viewBox="0 0 420 260" preserveAspectRatio="xMidYMid meet">
        <line className="branch-line" x1="60" y1="36" x2="60" y2="232" stroke="oklch(0.78 0.14 220)" opacity="0.4" />
        <line className="branch-line" x1="130" y1="92" x2="130" y2="204" stroke="oklch(0.72 0.15 150)" opacity="0.4" />
        <line className="branch-line" x1="200" y1="120" x2="200" y2="120" stroke="oklch(0.7 0.18 30)" opacity="0.4" />
        <line className="branch-line" x1="270" y1="176" x2="270" y2="176" stroke="oklch(0.68 0.15 290)" opacity="0.4" />
        <path className="merge-arc" d="M 130 99 C 130 87, 60 76, 60 64" stroke="oklch(0.72 0.15 150)" opacity="0.55" />
        <path className="merge-arc" d="M 200 127 C 200 115, 130 104, 130 92" stroke="oklch(0.7 0.18 30)" opacity="0.55" />
        <path className="merge-arc" d="M 270 183 C 270 171, 130 160, 130 148" stroke="oklch(0.68 0.15 290)" opacity="0.55" />
        <circle className="commit-node" cx="60" cy="36" r="5" fill="oklch(0.78 0.14 220)" stroke="oklch(0.78 0.14 220)" filter="drop-shadow(0 0 4px oklch(0.78 0.14 220))" />
        <text className="commit-hash font-mono-jb" x="295" y="31">a3f01b</text>
        <text className="commit-label font-sans" x="295" y="43">release: v2.4.0</text>
        <circle className="commit-node" cx="60" cy="64" r="6" fill="oklch(0.78 0.14 220)" stroke="oklch(0.78 0.14 220)" filter="drop-shadow(0 0 4px oklch(0.78 0.14 220))" />
        <circle className="commit-node-inner" cx="60" cy="64" r="2.5" />
        <text className="commit-hash font-mono-jb" x="295" y="59">b8d2c4</text>
        <text className="commit-label font-sans" x="295" y="71">merge dev</text>
        <circle className="commit-node" cx="130" cy="92" r="6" fill="oklch(0.72 0.15 150)" stroke="oklch(0.72 0.15 150)" filter="drop-shadow(0 0 4px oklch(0.72 0.15 150))" />
        <circle className="commit-node-inner" cx="130" cy="92" r="2.5" />
        <text className="commit-hash font-mono-jb" x="295" y="87">c1e9a7</text>
        <text className="commit-label font-sans" x="295" y="99">merge feat</text>
        <circle className="commit-node" cx="200" cy="120" r="5" fill="oklch(0.7 0.18 30)" stroke="oklch(0.7 0.18 30)" filter="drop-shadow(0 0 4px oklch(0.7 0.18 30))" />
        <text className="commit-hash font-mono-jb" x="295" y="115">d4f8b2</text>
        <text className="commit-label font-sans" x="295" y="127">feat: parallel reconciler</text>
        <circle className="commit-node" cx="130" cy="148" r="6" fill="oklch(0.72 0.15 150)" stroke="oklch(0.72 0.15 150)" filter="drop-shadow(0 0 4px oklch(0.72 0.15 150))" />
        <circle className="commit-node-inner" cx="130" cy="148" r="2.5" />
        <text className="commit-hash font-mono-jb" x="295" y="143">e7c0a9</text>
        <text className="commit-label font-sans" x="295" y="155">merge fix</text>
        <circle className="commit-node" cx="270" cy="176" r="5" fill="oklch(0.68 0.15 290)" stroke="oklch(0.68 0.15 290)" filter="drop-shadow(0 0 4px oklch(0.68 0.15 290))" />
        <text className="commit-hash font-mono-jb" x="295" y="171">f2a51e</text>
        <text className="commit-label font-sans" x="295" y="183">fix: signal leak</text>
        <circle className="commit-node" cx="130" cy="204" r="5" fill="oklch(0.72 0.15 150)" stroke="oklch(0.72 0.15 150)" filter="drop-shadow(0 0 4px oklch(0.72 0.15 150))" />
        <text className="commit-hash font-mono-jb" x="295" y="199">8b3d10</text>
        <text className="commit-label font-sans" x="295" y="211">chore: bump deps</text>
        <circle className="commit-node" cx="60" cy="232" r="5" fill="oklch(0.78 0.14 220)" stroke="oklch(0.78 0.14 220)" filter="drop-shadow(0 0 4px oklch(0.78 0.14 220))" />
        <text className="commit-hash font-mono-jb" x="295" y="227">9c4f22</text>
        <text className="commit-label font-sans" x="295" y="239">docs: orbital guide</text>
        <text className="branch-tag font-mono-jb" x="82" y="20" fill="oklch(0.78 0.14 220)">main</text>
        <line x1="60" y1="26" x2="60" y2="38" stroke="oklch(0.78 0.14 220)" strokeWidth="2" opacity="0.5" />
        <text className="branch-tag font-mono-jb" x="152" y="20" fill="oklch(0.72 0.15 150)">dev</text>
        <line x1="130" y1="26" x2="130" y2="38" stroke="oklch(0.72 0.15 150)" strokeWidth="2" opacity="0.5" />
        <text className="branch-tag font-mono-jb" x="222" y="20" fill="oklch(0.7 0.18 30)">feat/parallel</text>
        <line x1="200" y1="26" x2="200" y2="38" stroke="oklch(0.7 0.18 30)" strokeWidth="2" opacity="0.5" />
        <text className="branch-tag font-mono-jb" x="292" y="20" fill="oklch(0.68 0.15 290)">fix/leak</text>
        <line x1="270" y1="26" x2="270" y2="38" stroke="oklch(0.68 0.15 290)" strokeWidth="2" opacity="0.5" />
      </svg>
      <div className="git-legend mt-2 pt-2 font-mono-jb">
        <div className="gl-row"><span className="gl-dot bg-[oklch(0.78_0.14_220)] shadow-[0_0_6px_oklch(0.78_0.14_220/0.6)]"></span>main</div>
        <div className="gl-row"><span className="gl-dot bg-[oklch(0.72_0.15_150)] shadow-[0_0_6px_oklch(0.72_0.15_150/0.6)]"></span>dev</div>
        <div className="gl-row"><span className="gl-dot bg-[oklch(0.7_0.18_30)] shadow-[0_0_6px_oklch(0.7_0.18_30/0.6)]"></span>feat</div>
        <div className="gl-row"><span className="gl-dot bg-[oklch(0.68_0.15_290)] shadow-[0_0_6px_oklch(0.68_0.15_290/0.6)]"></span>fix</div>
      </div>
    </div>
  );
}

export function CodexBackCoverPage({ owner, name }: CodexBackCoverProps) {
  return (
    <div className="h-full">
      <PageHeader title="CODEX" num="뒷표지" />
      <div className="flex flex-col justify-center items-center text-center h-[calc(100%-60px)]">
        <div className="w-[60px] h-[60px] rounded-full border border-(--accent) flex items-center justify-center text-(--accent) font-mono-jb text-[11px] tracking-[0.2em] mb-6 shadow-[0_0_18px_var(--accent-glow)]">END</div>
        <div className="font-mono-jb text-[9.5px] tracking-[0.25em] text-(--text-muted) mb-[14px]">OBSERVATION COMPLETE</div>
        <div className="text-sm text-(--text-dim) leading-[1.7] max-w-[260px] font-sans">관측 기록을 닫습니다.<br />{owner} / {name} 의 다음 궤도 주기를 기다립니다.</div>
      </div>
    </div>
  );
}
