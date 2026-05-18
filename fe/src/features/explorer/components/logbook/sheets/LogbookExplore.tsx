import React, { useRef, useState, useEffect, useMemo } from 'react';
import mermaid from 'mermaid';
import { useLogbookSearch } from '../../../hooks/useLogbookData';
import type { RepoData } from '../../../../../types/github';

mermaid.initialize({
  startOnLoad: false,
  theme: 'base',
  themeVariables: {
    fontFamily: 'Pretendard, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    fontSize: '14.5px',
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

function ZoomableMermaid({ code, diagramReady, diagramLoading, diagramFailed, fetchDiagram, selected, active, onSelect }: { code: string, diagramReady: boolean, diagramLoading: boolean, diagramFailed: boolean, fetchDiagram: (force?: boolean) => void, selected: string | null, active: boolean, onSelect: (path: string) => void }) {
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

    // 1. URL 앵커 태그가 있다면 최우선적으로 리포지토리 상대 경로 추출 (ex: src/App.tsx)
    const anchorEl = node.closest('a') || node.querySelector('a');
    const href = anchorEl?.getAttribute('href') || anchorEl?.getAttribute('xlink:href');
    
    let text = "";
    if (href) {
      const blobMatch = href.match(/\/blob\/[^/]+\/(.+)$/);
      if (blobMatch) {
        text = decodeURIComponent(blobMatch[1]);
      }
    }

    // 2. 앵커 태그가 없거나 매칭 실패 시 텍스트 파싱 폴백
    if (!text) {
      const labelEl = node.querySelector('.nodeLabel, foreignObject span, foreignObject div, foreignObject p, .label, text');
      text = labelEl?.textContent?.replace(/\s+/g, ' ').trim() || node.textContent?.trim() || "";
      text = text.replace(/^["'](.*)["']$/, '$1');

      // 대괄호 안에 들어있는 파일명만 추출 시도 (ex: AppOrchestrator [App.tsx] -> App.tsx)
      const bracketMatch = text.match(/\[([^\]]+)\]/);
      if (bracketMatch) {
        text = bracketMatch[1].trim();
      }
    }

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
      // 1. 앵커 태그의 URL 경로가 selected와 일치하는지 먼저 검사
      const anchorEl = n.closest('a') || n.querySelector('a');
      const href = anchorEl?.getAttribute('href') || anchorEl?.getAttribute('xlink:href');
      if (href) {
        const blobMatch = href.match(/\/blob\/[^/]+\/(.+)$/);
        if (blobMatch && decodeURIComponent(blobMatch[1]) === selected) {
          return true;
        }
      }

      // 2. 텍스트 라벨 매칭 폴백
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
      {svg ? (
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
      ) : diagramFailed ? (
        <div className="diagram-loading" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-fade)', textAlign: 'center', padding: '0 20px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.8 }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span style={{ font: '600 10.5px/1.4 "JetBrains Mono", monospace', letterSpacing: '0.18em', textTransform: 'uppercase', color: '#ef4444' }}>
            다이어그램 로딩 실패
          </span>
          <p style={{ font: '400 11px/1.4 "Space Grotesk", sans-serif', color: 'var(--ink-fade)', margin: 0, maxWidth: '280px' }}>
            다이어그램 데이터를 불러오지 못했습니다.
          </p>
          <button 
            onClick={() => fetchDiagram(true)} 
            style={{ 
              marginTop: '8px', 
              padding: '6px 14px', 
              font: '600 10px "JetBrains Mono", monospace', 
              letterSpacing: '0.08em', 
              textTransform: 'uppercase', 
              border: '1px solid var(--ink-soft)', 
              borderRadius: '4px', 
              background: 'transparent', 
              color: 'var(--ink-soft)', 
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = 'var(--ink-soft)'; e.currentTarget.style.color = '#14110d'; }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--ink-soft)'; }}
          >
            다시 시도
          </button>
        </div>
      ) : !diagramReady ? (
        <div className="diagram-loading" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-fade)', textAlign: 'center', padding: '0 20px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--ink-fade)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.7 }}>
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span style={{ font: '500 10.5px/1.4 "JetBrains Mono", monospace', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--ink-soft)' }}>
            아키텍처 분석이 완료되지 않았습니다.
          </span>
          <p style={{ font: '400 11px/1.4 "Space Grotesk", sans-serif', color: 'var(--ink-fade)', margin: 0, maxWidth: '280px' }}>
            백엔드에서 분석을 진행하고 있습니다. 분석 완료 시 알림이 전송됩니다.
          </p>
        </div>
      ) : (
        <div className="diagram-loading" style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: '14px', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-fade)' }}>
          <div className="diagram-spinner" />
          <span style={{ font: '500 10.5px/1 "JetBrains Mono", monospace', letterSpacing: '0.18em', textTransform: 'uppercase', color: 'var(--ink-soft)' }}>
            {diagramLoading ? "다이어그램 로딩 중..." : "다이어그램 대기 중..."}
          </span>
        </div>
      )}
    </div>
  );
}

export const ExplorePage = React.memo(({ repo, diagram, diagramReady, diagramLoading, diagramFailed, fetchDiagram, selected, onSelect, active }: { repo: RepoData, diagram: string, diagramReady: boolean, diagramLoading: boolean, diagramFailed: boolean, fetchDiagram: (force?: boolean) => void, selected: string | null, onSelect: (path: string) => void, active: boolean }) => {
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
          <ZoomableMermaid code={diagram} diagramReady={diagramReady} diagramLoading={diagramLoading} diagramFailed={diagramFailed} fetchDiagram={fetchDiagram} selected={selected} active={active} onSelect={onSelect} />
        </div>

        <footer className="page-footer">
          <span>Section / Index</span>
          <span className="page-num-stamp">— 04 —</span>
        </footer>
      </div>
    </div>
  );
});
