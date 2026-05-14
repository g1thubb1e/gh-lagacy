import React, { useRef, useState, useEffect, useMemo, Fragment } from 'react';
import mermaid from 'mermaid';
import { useLogbookSummary, useLogbookSearch, useLogbookContent } from '../../hooks/useLogbookData';
import { useDebounce } from '../../../../hooks/useDebounce';
import type { RepoData } from '../../../../types/github';

export function Cover({ repo }: { repo: RepoData }) {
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
          <div className="cover-repo-owner">@{repo?.parseData?.owner}</div>
          <h1 className="cover-repo-name">
            {parts.map((p, i) => (
              <Fragment key={i}>
                {p}
                {i < parts.length - 1 && <span className="slash">/</span>}
              </Fragment>
            ))}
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
      <div className="cover-mark">EST<br/>2026</div>
    </div>
  );
}

export function SummaryPage({ repo }: { repo: RepoData }) {
  const { data: summary } = useLogbookSummary(repo?.parseData?.owner, repo?.name);
  
  const paragraphs = summary?.explanation
    ? summary.explanation.split(/\d+\)\s+/).map(s => s.trim()).filter(Boolean)
    : [];

  const lead = paragraphs[0] || 'Fetching AI summary...';
  const body = paragraphs.slice(1);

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

        <div className="summary-body">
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
}

export function StackPage({ repo }: { repo: RepoData }) {
  const langs = [{ name: repo.language || 'Unknown', percent: 100, color: 'oklch(0.55 0.14 250)' }];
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
            {langs.length} LANGS / 1 TOOLS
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
              title={`${l.name} ${l.percent}%`}
            />
          ))}
        </div>

        <div className="lang-list">
          {langs.map(l => (
            <div key={l.name} className="lang-row">
              <span className="swatch" style={{ background: l.color }}></span>
              <span>{l.name}</span>
              <span className="pct">{l.percent.toFixed(1)}%</span>
            </div>
          ))}
        </div>

        <footer className="page-footer">
          <span className="page-num-stamp">— 03 —</span>
          <span>Section / Composition</span>
        </footer>
      </div>
    </div>
  );
}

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
      });
    } catch (e) {
      console.warn("mermaid render failed", e);
    }
    return () => { cancelled = true; };
  }, [code]);

  useEffect(() => {
    if (!svg || !innerRef.current || !bindRef.current) return;
    try { 
      bindRef.current(innerRef.current); 
      
      const nodes = innerRef.current.querySelectorAll('.node');
      nodes.forEach(n => {
        n.addEventListener('click', () => {
          const lbl = n.querySelector('.nodeLabel, foreignObject span, foreignObject p');
          if (lbl && lbl.textContent) {
            onSelect(lbl.textContent.trim());
          }
        });
        (n as HTMLElement).style.cursor = 'pointer';
      });
    } catch {}
  }, [svg, onSelect]);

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
    innerRef.current.querySelectorAll(".node").forEach(n => n.classList.remove("selected"));
    if (!selected) return;
    const target = Array.from(innerRef.current.querySelectorAll(".node")).find(n => {
      const lbl = n.querySelector(".nodeLabel, foreignObject span, foreignObject p");
      return lbl && selected.endsWith(lbl.textContent?.trim() || "___");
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
    if ((e.target as Element).closest(".node")) return;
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
    >
      <div className="diagram-hint">
        <span className="key">drag</span> pan · <span className="key">wheel</span> zoom · <span className="key">click</span> select
      </div>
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
    </div>
  );
}

export function ExplorePage({ repo, diagram, selected, onSelect, active }: { repo: RepoData, diagram: string, selected: string | null, onSelect: (path: string) => void, active: boolean }) {
  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 300);
  const [focused, setFocused] = useState(false);

  const { data: searchData, isLoading } = useLogbookSearch(repo?.parseData?.owner, repo?.name, debouncedQ);
  
  const matches = useMemo(() => {
    if (!searchData) return [];
    if (searchData.matches) return searchData.matches;
    if (searchData.singleMatchContent) return [searchData.singleMatchContent];
    return [];
  }, [searchData]);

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
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 180)}
            />
            <span className="search-blink"></span>
          </div>
          {focused && debouncedQ && !isLoading && matches.length > 0 && (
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
          {focused && debouncedQ && !isLoading && matches.length === 0 && (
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
}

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

export function FileDetailPage({ repo, filePath }: { repo: RepoData, filePath: string | null }) {
  const { data: fileData, isLoading } = useLogbookContent(repo?.parseData?.owner, repo?.name, filePath || undefined);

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

  const parts = filePath.split("/");
  const name = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";

  let content = "";
  if (fileData?.content) {
    if (fileData.encoding === 'base64') {
      try {
        content = atob(fileData.content);
      } catch {
        content = fileData.content;
      }
    } else {
      content = fileData.content;
    }
  } else if (isLoading) {
    content = "Loading...";
  }

  const lines = (content || "").split("\n");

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

        <h2 className="file-name">
          {base}<span className="ext">{ext}</span>
        </h2>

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
              {lines.map((line, i) => (
                <div className="line" key={i}>
                  <span className="lineno">{i + 1}</span>
                  <span className="linecode">
                    {highlight(line, ext.slice(1)).map((tk, j) => (
                      <span key={j} className={tk.c}>{tk.t}</span>
                    ))}
                  </span>
                </div>
              ))}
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
}

export function BackCover({ repo }: { repo: RepoData }) {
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
}
