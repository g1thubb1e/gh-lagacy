import React, { useRef, useState, useEffect, useMemo, Fragment } from 'react';
import { ExternalLink } from 'lucide-react';
import mermaid from 'mermaid';
import { useLogbookSummary, useLogbookSearch, useLogbookContent } from '../../hooks/useLogbookData';
import type { RepoData } from '../../../../types/github';

const LANG_COLORS: Record<string, string> = {
  JavaScript: '#FFD700',
  TypeScript: '#0099FF',
  Python: '#45D4FF',
  Java: '#FFA500',
  Go: '#00E5FF',
  Rust: '#FF5722',
  C: '#D1D1D1',
  'C++': '#FF4081',
  HTML: '#FF4E11',
  CSS: '#B15BFF',
  Shell: '#89e051',
  default: 'var(--accent)'
};

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    fontFamily: '"Space Grotesk", sans-serif',
    primaryColor: '#c5ed3a',
    primaryTextColor: '#14110d',
    primaryBorderColor: '#6b6357',
    lineColor: '#6b6357',
    secondaryColor: '#e9e0cc',
    tertiaryColor: '#e9e0cc',
    nodeBorder: '#14110d',
    clusterBkg: 'rgba(20, 17, 13, 0.05)',
    clusterBorder: 'rgba(20, 17, 13, 0.2)'
  },
  securityLevel: 'loose',
});

export const Cover = React.memo(({ repo }: { repo: RepoData }) => {
  const parts = repo.name.split('-');
  return (
    <div className="cover-face">
      <div className="cover-vertical">
        REPOSITORY · LOGBOOK · VOL. 026 · ARCHIVED
      </div>
      <div className="cover-inner">
        <div className="cover-top">
          <div className="cover-tag"><span className="square"></span> ARCHIVED ENTRY</div>
          <div className="cover-vol">No. 026 / 2026</div>
        </div>

        <div className="cover-title-block">
          <div className="cover-stamp">A REPOSITORY LOGBOOK</div>
          <div className="cover-repo-owner">@{repo?.parseData?.owner || repo?.full_name?.split('/')[0]}</div>
          <h1 className="cover-repo-name">
            <span>{repo?.parseData?.owner || repo?.full_name?.split('/')[0]}</span>
            <span className="slash">/</span>
            {repo?.name}
          </h1>
          <div className="cover-rule">
            <span>github.com/{repo.full_name}</span>
            <span className="line"></span>
            <span>main</span>
          </div>

          <div className="cover-bottom">
            <div className="cover-stat">
              <div className="k">Commits</div>
              <div className="v">{repo.commits_count}</div>
            </div>
            <div className="cover-stat">
              <div className="k">Stars</div>
              <div className="v">{repo.stargazers_count}</div>
            </div>
            <div className="cover-stat">
              <div className="k">Contributors</div>
              <div className="v">{repo.contributors_count}</div>
            </div>
            <div className="cover-stat">
              <div className="k">Forks</div>
              <div className="v">{repo.forks_count}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="cover-mark">EST<br />2026</div>
    </div>
  );
});

export const SummaryPage = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: summary } = useLogbookSummary(repo?.parseData?.owner, repo?.name);

  const paragraphs = useMemo(() => summary?.explanation
    ? summary.explanation.split(/\d+\)\s+/).map(s => s.trim()).filter(Boolean)
    : [], [summary]);

  const lead = paragraphs[0] || 'Fetching AI summary...';
  const body = paragraphs.slice(1);
  const totalLength = summary?.explanation?.length || 0;
  const isLong = totalLength > 400;
  const isVeryLong = totalLength > 800;

  return (
    <div className="page-paper is-left">
      <div className="page-inner is-left">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">01</span>
            <span>SUMMARY</span>
          </div>
          <div className="page-section-title">
            <strong>AI-COMPILED</strong>
            ARCHIVED · v0.2.0
          </div>
        </header>

        <div className={`summary-body ${isVeryLong ? 'is-very-long' : isLong ? 'is-long' : ''}`}>
          <p className="summary-lead">
            <span className="accent">{repo.name}</span> {lead}
          </p>
          {body.map((p, i) => (
            <p key={i} className="summary-para">
              <span className="marker">{String(i + 2).padStart(2, '0')}</span>
              <span>{p}</span>
            </p>
          ))}
          <p className="summary-byline">
            Compiled by AI · 2026.05.14 03:42 UTC
          </p>
        </div>

        <footer className="page-footer">
          <span>Section / Summary</span>
          <span className="page-num-stamp">— 02 —</span>
        </footer>
      </div>
    </div>
  );
});

export const StackPage = React.memo(({ repo }: { repo: RepoData }) => {
  const langData = repo.parseData?.languages || {};
  const total = Object.values(langData).reduce((a, b) => a + b, 0);

  const langs = useMemo(() => {
    if (total === 0) {
      return [{ name: repo.language || 'Unknown', percent: 100, color: 'var(--accent)' }];
    }
    return Object.entries(langData)
      .map(([name, val]) => ({
        name,
        percent: (val / total) * 100,
        color: LANG_COLORS[name] || LANG_COLORS.default
      }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 12);
  }, [langData, total, repo.language]);

  return (
    <div className="page-paper is-right">
      <div className="page-inner is-right">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">02</span>
            <span>COMPOSITION</span>
          </div>
          <div className="page-section-title">
            <strong>STACK · LANGUAGES</strong>
            {langs.length} LANGS / COMPOSITION
          </div>
        </header>

        <div className="stack-section-label">
          <span>LANGUAGE COMPOSITION</span>
          <span className="count">{langs.length}</span>
        </div>

        <div className="lang-bar">
          {langs.map(l => (
            <div
              key={l.name}
              className="seg"
              style={{ width: `${l.percent}%`, background: l.color }}
              title={`${l.name} ${l.percent.toFixed(1)}%`}
            />
          ))}
        </div>

        <div className="lang-list">
          {langs.map(l => (
            <div key={l.name} className="lang-row">
              <span className="swatch" style={{ background: l.color }}></span>
              <span className="name">{l.name}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${l.percent}%`, background: l.color }} />
              </div>
              <span className="pct">{l.percent.toFixed(1)}%</span>
            </div>
          ))}
        </div>

        <div className="stack-section-label" style={{ marginTop: '24px' }}>
          <span>PRIMARY INFRASTRUCTURE</span>
        </div>
        <div className="infra-grid">
          <div className="infra-item">
            <div className="k">RUNTIME</div>
            <div className="v">{repo.language || 'Multiple'}</div>
          </div>
          <div className="infra-item">
            <div className="k">ENVIRONMENT</div>
            <div className="v">Production</div>
          </div>
          <div className="infra-item">
            <div className="k">STARS</div>
            <div className="v">{(repo.stargazers_count / 1000).toFixed(1)}k</div>
          </div>
        </div>

        <footer className="page-footer">
          <span className="page-num-stamp">— 03 —</span>
          <span>Section / Stack</span>
        </footer>
      </div>
    </div>
  );
});

function ZoomableMermaid({ code, selected, active, onSelect }: { code: string, selected: string | null, active: boolean, onSelect: (path: string) => void }) {
  const innerRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [svg, setSvg] = useState('');
  const [natSize, setNatSize] = useState<{ w: number, h: number } | null>(null);
  const [tx, setTx] = useState({ x: 0, y: 0, scale: 1 });
  const [drag, setDrag] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const bindRef = useRef<((el: Element) => void) | null>(null);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    const id = "mmd-" + Math.random().toString(36).slice(2);

    const timer = setTimeout(() => {
      try {
        mermaid.render(id, code).then(({ svg: renderedSvg, bindFunctions }) => {
          if (cancelled) return;
          let w = 800, h = 600;
          const vb = renderedSvg.match(/viewBox="([\-\d.]+)\s+([\-\d.]+)\s+([\d.]+)\s+([\d.]+)"/);
          if (vb) { w = parseFloat(vb[3]); h = parseFloat(vb[4]); }
          let cleaned = renderedSvg
            .replace(/style="max-width:[^"]*"/g, "")
            .replace(/\swidth="[^"]*"/, "")
            .replace(/\sheight="[^"]*"/, "")
            .replace(/<svg /, `<svg width="${w}" height="${h}" `);
          bindRef.current = bindFunctions as any;
          setNatSize({ w, h });
          setSvg(cleaned);
        }).catch(err => {
          console.warn("mermaid render promise rejected", err);
        });
      } catch (e) {
        console.warn("mermaid render failed synchronously", e);
      }
    }, 400);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [code]);

  useEffect(() => {
    if (!svg || !innerRef.current) return;
    try {
      if (bindRef.current) bindRef.current(innerRef.current);
    } catch { }
  }, [svg]);

  const onCanvasClick = (e: React.MouseEvent) => {
    const target = e.target as Element;
    const node = target.closest('.node, .mermaid-node, g[id^="flowchart-"], [class*="node"]');
    if (!node) return;

    e.preventDefault();
    e.stopPropagation();

    const labelEl = node.querySelector('.nodeLabel, foreignObject span, foreignObject div, foreignObject p, .label, text');
    let text = labelEl?.textContent?.replace(/\s+/g, ' ').trim() || node.textContent?.trim() || "";
    text = text.replace(/^["'](.*)["']$/, '$1');

    if (text) {
      onSelect(text);
    }
  };


  useEffect(() => {
    if (!svg || !natSize) return;
    let raf: number;
    let attempts = 0;
    const tryFit = () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      const wRect = wrap.getBoundingClientRect();
      if (wRect.width < 40 && attempts < 30) {
        attempts++;
        raf = requestAnimationFrame(tryFit);
        return;
      }
      const padding = 48;
      const scale = Math.min(1, Math.min(
        (wRect.width - padding) / natSize.w,
        (wRect.height - padding) / natSize.h,
      ));
      setTx({
        x: -natSize.w * scale / 2,
        y: -natSize.h * scale / 2,
        scale,
      });
    };
    raf = requestAnimationFrame(tryFit);
    return () => { if (raf) cancelAnimationFrame(raf); };
  }, [svg, natSize, active]);

  useEffect(() => {
    if (!innerRef.current) return;
    innerRef.current.querySelectorAll(".node, .mermaid-node, g[id^='flowchart-']").forEach(n => n.classList.remove("selected"));
    if (!selected) return;
    const target = Array.from(innerRef.current.querySelectorAll(".node, .mermaid-node, g[id^='flowchart-']")).find(n => {
      const lbl = n.querySelector(".nodeLabel, foreignObject span, foreignObject div, foreignObject p, .label, text");
      const text = lbl?.textContent?.replace(/\s+/g, ' ').trim() || n.textContent?.trim() || "";
      return text === selected || selected.endsWith(text) || text.endsWith(selected);
    });
    if (target) target.classList.add("selected");
  }, [selected, svg]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const cx = e.clientX - rect.left - rect.width / 2;
    const cy = e.clientY - rect.top - rect.height / 2;
    const delta = -e.deltaY * 0.0015;
    setTx(t => {
      const newScale = Math.max(0.3, Math.min(3.5, t.scale * (1 + delta)));
      const k = newScale / t.scale;
      return {
        scale: newScale,
        x: cx - (cx - t.x) * k,
        y: cy - (cy - t.y) * k,
      };
    });
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const handler = (e: Event) => onWheel(e as unknown as React.WheelEvent);
    wrap.addEventListener("wheel", handler, { passive: false });
    return () => wrap.removeEventListener("wheel", handler);
  }, []);

  const onMouseDown = (e: React.MouseEvent) => {
    if ((e.target as Element).closest(".node, .mermaid-node, g[id^='flowchart-'], [class*='node']")) return;
    setDrag(true);
    dragStart.current = { x: e.clientX, y: e.clientY, tx: tx.x, ty: tx.y };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!drag) return;
    setTx(t => ({
      ...t,
      x: dragStart.current.tx + (e.clientX - dragStart.current.x),
      y: dragStart.current.ty + (e.clientY - dragStart.current.y),
    }));
  };
  const onMouseUp = () => setDrag(false);

  const zoom = (factor: number) => setTx(t => ({
    ...t,
    scale: Math.max(0.3, Math.min(3.5, t.scale * factor)),
  }));
  const reset = () => {
    if (!natSize || !wrapRef.current) return;
    const wRect = wrapRef.current.getBoundingClientRect();
    const padding = 48;
    const scale = Math.min(1, Math.min(
      (wRect.width - padding) / natSize.w,
      (wRect.height - padding) / natSize.h,
    ));
    setTx({
      x: -natSize.w * scale / 2,
      y: -natSize.h * scale / 2,
      scale,
    });
  };

  return (
    <div
      className={`diagram-canvas${drag ? " dragging" : ""}`}
      ref={wrapRef}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
      onClick={onCanvasClick}
    >
      <div className="diagram-hint">
        <span className="key">drag</span> pan · <span className="key">wheel</span> zoom · <span className="key">click</span> select
      </div>
      {active ? (
        <>
          <div
            className="diagram-inner"
            ref={innerRef}
            style={{ transform: `translate(${tx.x}px, ${tx.y}px) scale(${tx.scale})` }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <div className="diagram-controls">
            <button onClick={() => zoom(0.85)} title="zoom out">−</button>
            <div className="zoom-display">{(tx.scale * 100).toFixed(0)}%</div>
            <button onClick={() => zoom(1.18)} title="zoom in">+</button>
            <button onClick={reset} title="fit" style={{ borderLeft: "1px solid var(--rule)" }}>⊕</button>
          </div>
        </>
      ) : (
        <div className="diagram-loading" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-fade)' }}>
          Rendering Architecture...
        </div>
      )}
    </div>
  );
}

export const ExplorePage = React.memo(({ repo, diagram, selected, onSelect, active }: { repo: RepoData, diagram: string, selected: string | null, onSelect: (path: string) => void, active: boolean }) => {
  const [q, setQ] = useState("");
  const [triggerQ, setTriggerQ] = useState("");
  const [focused, setFocused] = useState(false);

  const { data: searchData, isLoading } = useLogbookSearch(repo?.parseData?.owner, repo?.name, triggerQ);

  const matches = useMemo(() => {
    if (!searchData) return [];
    if (searchData.matches) return searchData.matches;
    if (searchData.singleMatchContent) return [searchData.singleMatchContent];
    return [];
  }, [searchData]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setTriggerQ(q);
    }
  };

  return (
    <div className="page-paper is-left">
      <div className="page-inner is-left">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">03</span>
            <span>INDEX</span>
          </div>
          <div className="page-section-title">
            <strong>EXPLORE</strong>
            ref/main
          </div>
        </header>

        <div className="explore-search">
          <div className="search-input-wrap">
            <span className="label">FIND</span>
            <input
              className="search-input"
              placeholder="filename, path…"
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 180)}
            />
            <span className="search-blink"></span>
          </div>
          {focused && triggerQ && !isLoading && matches.length > 0 && (
            <div className="search-results">
              {matches.map((m: any) => (
                <div
                  key={m.path}
                  className={`search-result${selected === m.path ? " active" : ""}`}
                  onMouseDown={(e) => { e.preventDefault(); onSelect(m.path); setQ(""); setFocused(false); }}
                >
                  <span className="ext">.{m.extension || m.path.split('.').pop()}</span>
                  <span className="path">{m.path}</span>
                  <span className="size">{m.size}B</span>
                </div>
              ))}
            </div>
          )}
          {focused && triggerQ && !isLoading && matches.length === 0 && (
            <div className="search-results">
              <div className="search-result" style={{ cursor: "default" }}>
                <span className="ext">∅</span>
                <span className="path">No matches for "{q}"</span>
                <span className="size">—</span>
              </div>
            </div>
          )}
        </div>

        <div className="diagram-wrap">
          <ZoomableMermaid code={diagram} selected={selected} active={active} onSelect={onSelect} />
        </div>

        <footer className="page-footer">
          <span>Section / Index</span>
          <span className="page-num-stamp">— 04 —</span>
        </footer>
      </div>
    </div>
  );
});

function highlight(line: string, ext: string) {
  if (!line) return [{ t: line, c: "" }];
  const isTs = ext === "ts" || ext === "tsx" || ext === "js" || ext === "java";
  let rest = line;
  const cIdx = rest.indexOf("//");
  let comment = "";
  if (cIdx >= 0 && !rest.slice(0, cIdx).includes('"') && !rest.slice(0, cIdx).includes("'")) {
    comment = rest.slice(cIdx);
    rest = rest.slice(0, cIdx);
  }

  const kw = /\b(import|from|export|default|const|let|var|function|return|if|else|for|while|class|new|interface|type|extends|implements|public|private|protected|async|await|try|catch|throw|null|undefined|true|false|this|as|in|of|typeof|package|@Entity|@Table|@Id|@GeneratedValue|@Column)\b/g;
  const str = /(["'`])(?:\\.|(?!\1).)*\1/g;
  const num = /\b\d+(?:\.\d+)?\b/g;

  const tokens = [];
  let i = 0;
  while (i < rest.length) {
    str.lastIndex = i;
    const sm = str.exec(rest);
    if (sm && sm.index === i) {
      tokens.push({ t: sm[0], c: "str" });
      i += sm[0].length;
      continue;
    }
    let matched = false;
    kw.lastIndex = i;
    const km = kw.exec(rest);
    if (km && km.index === i && isTs) {
      tokens.push({ t: km[0], c: "kw" });
      i += km[0].length;
      matched = true;
    }
    if (matched) continue;
    num.lastIndex = i;
    const nm = num.exec(rest);
    if (nm && nm.index === i) {
      tokens.push({ t: nm[0], c: "num" });
      i += nm[0].length;
      continue;
    }
    const nextStr = (() => { str.lastIndex = i + 1; const m = str.exec(rest); return m ? m.index : Infinity; })();
    const nextKw = (() => { kw.lastIndex = i + 1; const m = kw.exec(rest); return m ? m.index : Infinity; })();
    const nextNum = (() => { num.lastIndex = i + 1; const m = num.exec(rest); return m ? m.index : Infinity; })();
    const stop = Math.min(nextStr, nextKw, nextNum, rest.length);
    tokens.push({ t: rest.slice(i, stop), c: "" });
    i = stop;
  }
  if (comment) tokens.push({ t: comment, c: "com" });
  return tokens.length ? tokens : [{ t: "", c: "" }];
}

export const FileDetailPage = React.memo(({ repo, filePath, active }: { repo: RepoData, filePath: string | null, active: boolean }) => {
  const { data: fileData, isLoading } = useLogbookContent(repo?.parseData?.owner, repo?.name, filePath || undefined);

  const parts = (filePath || "").split("/");
  const name = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";

  const content = useMemo(() => {
    if (!fileData?.content) return isLoading ? "Loading..." : "";
    if (fileData.encoding === 'base64') {
      try { return atob(fileData.content); } catch { return fileData.content; }
    }
    return fileData.content;
  }, [fileData, isLoading]);

  const lines = useMemo(() => (content || "").split("\n"), [content]);

  const highlightedLines = useMemo(() => lines.map((line, i) => (
    <div className="line" key={i}>
      <span className="lineno">{i + 1}</span>
      <span className="linecode">
        {highlight(line, ext.slice(1)).map((tk, j) => (
          <span key={j} className={tk.c}>{tk.t}</span>
        ))}
      </span>
    </div>
  )), [lines, ext]);

  if (!filePath) {
    return (
      <div className="page-paper is-right">
        <div className="page-inner is-right">
          <header className="page-header">
            <div className="page-section-num">
              <span className="num">04</span>
              <span>ENTRY</span>
            </div>
            <div className="page-section-title">
              <strong>FILE DETAIL</strong>
              awaiting selection
            </div>
          </header>

          <div className="file-empty">
            <div className="glyph">∅</div>
            <div className="label">NO ENTRY SELECTED</div>
            <div className="sub">
              Pick a node from the diagram on the facing page, or type into the search index above.
            </div>
          </div>

          <footer className="page-footer">
            <span className="page-num-stamp">— 05 —</span>
            <span>Section / Entry</span>
          </footer>
        </div>
      </div>
    );
  }

  const fileGithubUrl = fileData?.html_url || (repo?.full_name ? `https://github.com/${repo.full_name}/blob/${repo.parseData?.defaultBranch || 'main'}/${filePath}` : null);

  return (
    <div className="page-paper is-right">
      <div className="page-inner is-right">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">04</span>
            <span>ENTRY</span>
          </div>
          <div className="page-section-title">
            <strong>FILE DETAIL</strong>
            {fileData?.size ?? "—"}B · sha {fileData?.sha?.slice(0, 7) ?? "—"}
          </div>
        </header>

        <div className="file-breadcrumbs">
          <span className="crumb">{repo?.parseData?.owner}/{repo?.name}</span>
          <span className="sep">/</span>
          {dirs.map((d, i) => (
            <Fragment key={i}>
              <span className="crumb">{d}</span>
              <span className="sep">/</span>
            </Fragment>
          ))}
          <span className="crumb last">{name}</span>
        </div>

        <div className="file-header-row">
          <div className="file-title-group">
            <div className="file-type-badge">{ext.slice(1).toUpperCase() || 'FILE'}</div>
            <h2 className="file-name">
              {base}<span className="ext">{ext}</span>
            </h2>
          </div>
          {fileGithubUrl && (
            <a
              href={fileGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="github-link-btn"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              <span>VIEW ON GITHUB</span>
              <ExternalLink size={11} strokeWidth={2.5} />
            </a>
          )}
        </div>


        <div className="file-meta-grid">
          <div className="file-meta">
            <div className="k">Size</div>
            <div className="v">{fileData?.size ?? "—"} B</div>
          </div>
          <div className="file-meta">
            <div className="k">Type</div>
            <div className="v">{ext || "—"}</div>
          </div>
          <div className="file-meta">
            <div className="k">SHA</div>
            <div className="v">{fileData?.sha?.slice(0, 10) ?? "—"}</div>
          </div>
          <div className="file-meta">
            <div className="k">Encoding</div>
            <div className="v">utf-8</div>
          </div>
        </div>

        <div className="file-code">
          <div className="file-code-inner">
            <pre>
              {active ? (
                highlightedLines
              ) : (
                <div style={{ padding: '20px', color: 'var(--ink-fade)' }}>Loading code entry...</div>
              )}
            </pre>
          </div>
        </div>



        <footer className="page-footer">
          <span className="page-num-stamp">— 05 —</span>
          <span>Section / Entry</span>
        </footer>
      </div>
    </div>
  );
});

export const BackCover = React.memo(({ repo }: { repo: RepoData }) => {
  return (
    <div className="backcover-face">
      <div className="cover-tag" style={{ position: "relative", zIndex: 2 }}>
        <span className="square"></span> END OF ENTRY
      </div>
      <div className="backcover-inner">
        <div className="backcover-sub">Logbook · Vol. 026</div>
        <div className="backcover-title">FIN.</div>
        <div className="backcover-sub">— compiled ARCHIVED —</div>
      </div>
      <div className="cover-tag" style={{ position: "relative", zIndex: 2, justifyContent: "flex-end" }}>
        <span>{repo?.parseData?.owner}/{repo?.name}</span>
      </div>
    </div>
  );
});
