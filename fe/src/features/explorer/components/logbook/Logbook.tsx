import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useKey } from '../../../../hooks/useKeyboard';
import { Cover, LogbookOverviewLeft, LogbookOverviewRight, LogbookStrataLeft, LogbookStackRight, ExplorePage, FileDetailPage, BackCover } from './LogbookSheets';
import type { RepoData } from '../../../../types/github';
import '../../styles/logbook.css';

interface SheetProps {
  index: number;
  flipped: boolean;
  animating: boolean;
  front: React.ReactNode;
  back: React.ReactNode;
  onNext?: () => void;
  onPrev?: () => void;
  isTopRight?: boolean;
  isTopLeft?: boolean;
}

function Sheet({ index, flipped, animating, front, back, onNext, onPrev, isTopRight, isTopLeft }: SheetProps) {
  let z = flipped ? 100 + index : 100 - index;
  if (animating) z = 500;
  return (
    <div className={`sheet${flipped ? " flipped" : ""}`} style={{ zIndex: z }}>
      <div className="sheet-face front">
        {front}
        {isTopRight && !animating && !flipped && (
          <div className="corner-curl" onClick={(e) => { e.stopPropagation(); onNext?.(); }} />
        )}
      </div>
      <div className="sheet-face back">
        {back}
        {isTopLeft && !animating && flipped && (
          <div className="corner-curl-l" onClick={(e) => { e.stopPropagation(); onPrev?.(); }} />
        )}
      </div>
    </div>
  );
}

const TOTAL_SHEETS = 4;
const FLIP_MS = 1100;

interface BookProps {
  open?: boolean;
  flipped: number;
  onPrev: () => void;
  onNext: () => void;
  selectedFile: string | null;
  onSelectFile: (file: string) => void;
  repo: RepoData;
  diagram: string;
  diagramReady: boolean;
  diagramLoading: boolean;
  diagramFailed: boolean;
  fetchDiagram: (force?: boolean) => void;
}

function Book({ open, flipped, onPrev, onNext, selectedFile, onSelectFile, repo, diagram, diagramReady, diagramLoading, diagramFailed, fetchDiagram }: BookProps) {
  // Sheets are memoized WITHOUT `flipped` to avoid re-creating all content during flip animation.
  // The `active` prop is always `true` here — the components themselves handle visibility.
  const sheets = useMemo(() => [
    { front: <Cover repo={repo} />, back: <LogbookOverviewLeft repo={repo} /> },
    { front: <LogbookOverviewRight repo={repo} />, back: <LogbookStrataLeft repo={repo} /> },
    { front: <LogbookStackRight repo={repo} />, back: <ExplorePage repo={repo} diagram={diagram} diagramReady={diagramReady} diagramLoading={diagramLoading} diagramFailed={diagramFailed} fetchDiagram={fetchDiagram} selected={selectedFile} onSelect={onSelectFile} active /> },
    { front: <FileDetailPage repo={repo} filePath={selectedFile} active />, back: <BackCover repo={repo} /> },
  ], [repo, diagram, diagramReady, diagramLoading, diagramFailed, fetchDiagram, selectedFile, onSelectFile]);

  const [leftScale, setLeftScale] = useState(flipped / TOTAL_SHEETS);
  const [rightScale, setRightScale] = useState((TOTAL_SHEETS - flipped) / TOTAL_SHEETS);

  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);
  const prevFlipped = useRef(flipped);

  useEffect(() => {
    const prev = prevFlipped.current;
    if (prev === flipped) return;
    const idx = flipped > prev ? flipped - 1 : flipped;
    setAnimatingIndex(idx);
    const t = setTimeout(() => setAnimatingIndex(null), FLIP_MS + 80);
    prevFlipped.current = flipped;

    // Trigger bar animations on language strata when visible (flipped === 2)
    if (flipped === 2) {
      setTimeout(() => {
        const strataNodes = document.querySelectorAll('.stratum .pct-bar');
        strataNodes.forEach(n => {
          const el = n as HTMLElement;
          const target = el.dataset.w ? `${el.dataset.w}%` : '0%';
          el.style.transition = 'none';
          el.style.width = '0%';
          void el.offsetWidth; // Force reflow
          el.style.transition = 'width 1.6s cubic-bezier(0.2, 0.8, 0.2, 1)';
          el.style.width = target;
        });
      }, 500);
    }

    let timerId: any;
    if (flipped > prev) {
      // Flipping forward (right to left):
      // Right stack thickness decreases immediately
      setRightScale((TOTAL_SHEETS - flipped) / TOTAL_SHEETS);
      // Left stack thickness increases only after the page lands
      timerId = setTimeout(() => {
        setLeftScale(flipped / TOTAL_SHEETS);
      }, FLIP_MS);
    } else {
      // Flipping backward (left to right):
      // Left stack thickness decreases immediately
      setLeftScale(flipped / TOTAL_SHEETS);
      // Right stack thickness increases only after the page lands
      timerId = setTimeout(() => {
        setRightScale((TOTAL_SHEETS - flipped) / TOTAL_SHEETS);
      }, FLIP_MS);
    }

    return () => {
      clearTimeout(t);
      if (timerId) clearTimeout(timerId);
    };
  }, [flipped]);

  const isClosedFront = flipped === 0;
  const isClosedBack = flipped === TOTAL_SHEETS;
  const canPrev = flipped > 0;
  const canNext = flipped < TOTAL_SHEETS;

  const leftOpacity = leftScale === 0 ? 0 : 0.3 + 0.7 * leftScale;
  const rightOpacity = rightScale === 0 ? 0 : 0.3 + 0.7 * rightScale;

  const bookStyle = {
    '--left-scale': leftScale,
    '--left-opacity': leftOpacity,
    '--right-scale': rightScale,
    '--right-opacity': rightOpacity,
  } as React.CSSProperties;

  return (
    <div className="book-stage">
      <div 
        className={`book${open ? ' entering' : ''}${isClosedFront ? ' closed-front' : ''}${isClosedBack ? ' closed-back' : ''}`}
        style={bookStyle}
      >
        <div className="book-shadow" />
        <div className="book-base-left" />
        <div className="book-base-right" />

        <div className="edge left" />
        <div className="edge right" />

        {sheets.map((s, i) => (
          <Sheet
            key={i}
            index={i}
            flipped={i < flipped}
            animating={animatingIndex === i}
            front={s.front}
            back={s.back}
            onNext={onNext}
            onPrev={onPrev}
            isTopRight={i === flipped}
            isTopLeft={i === flipped - 1}
          />
        ))}

        <div className="spine-shadow" />

        {canPrev && (
          <div className="edge-zone left" onClick={onPrev}>
            <div className="glyph">
              <div className="arrow">←</div>
              <span>BACK</span>
            </div>
          </div>
        )}
        {canNext && (
          <div className="edge-zone right" onClick={onNext}>
            <div className="glyph">
              <div className="arrow">→</div>
              <span>NEXT</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface LogbookProps {
  open: boolean;
  onClose: () => void;
  repo: RepoData;
  diagram: string;
  diagramReady: boolean;
  diagramLoading: boolean;
  diagramFailed: boolean;
  fetchDiagram: (force?: boolean) => void;
}

export function Logbook({ open, onClose, repo, diagram, diagramReady, diagramLoading, diagramFailed, fetchDiagram }: LogbookProps) {
  const [flipped, setFlipped] = useState(0);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [scale, setScale] = useState(1);

  const handleSelectFile = React.useCallback((p: string) => {
    setSelectedFile(p);
    setFlipped(3);
  }, []);

  useEffect(() => {
    if (open) {
      setFlipped(0);
      setSelectedFile(null);
    }
  }, [open]);



  useEffect(() => {
    const fit = () => {
      const paddingX = 80;
      const paddingY = 120; // Exact space needed for top and bottom chrome
      const sx = Math.max(0.1, (window.innerWidth - paddingX) / 1240);
      const sy = Math.max(0.1, (window.innerHeight - paddingY) / 800);
      setScale(Math.min(1, Math.min(sx, sy)));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

  useKey('Escape', onClose, open);
  useKey('ArrowRight', () => setFlipped(f => Math.min(TOTAL_SHEETS, f + 1)), open);
  useKey('ArrowLeft', () => setFlipped(f => Math.max(0, f - 1)), open);

  if (!open) return null;

  const spreadLabel = ["COVER", "SUMMARY · OVERVIEW", "STRATA · LANGUAGES", "INDEX · ENTRY", "FIN"][flipped];

  return (
    <div className="modal-overlay logbook-root" data-screen-label="Logbook Modal">
      <div className="modal-chrome">
        <div className="chrome-tag">
          <span className="dot"></span>
          LOGBOOK / {repo?.parseData?.owner}/{repo?.name} · OPEN
        </div>
        <button className="chrome-close" onClick={onClose}>
          <span>CLOSE</span>
          <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
            <line x1="1" y1="1" x2="11" y2="11" />
            <line x1="11" y1="1" x2="1" y2="11" />
          </svg>
        </button>
      </div>

      <div className="book-scale" style={{ transform: `translate3d(-50%, -50%, 0) scale3d(${scale}, ${scale}, 1)` }}>
        <Book
          open={open}
          flipped={flipped}
          onPrev={() => setFlipped(f => Math.max(0, f - 1))}
          onNext={() => setFlipped(f => Math.min(TOTAL_SHEETS, f + 1))}
          selectedFile={selectedFile}
          onSelectFile={handleSelectFile}
          repo={repo}
          diagram={diagram}
          diagramReady={diagramReady}
          diagramLoading={diagramLoading}
          diagramFailed={diagramFailed}
          fetchDiagram={fetchDiagram}
        />
      </div>

      <div className="modal-chrome-bottom">
        <div className="page-indicator">
          <span>{String(flipped).padStart(2, "0")} / {String(TOTAL_SHEETS).padStart(2, "0")}</span>
          <div className="ticks">
            {Array.from({ length: TOTAL_SHEETS + 1 }, (_, i) => (
              <div key={i} className={`tick${i === flipped ? " active" : ""}`} />
            ))}
          </div>
          <span>{spreadLabel}</span>
        </div>
        <div className="nav-buttons">
          <button
            className="nav-btn"
            disabled={flipped === 0}
            onClick={() => setFlipped(f => Math.max(0, f - 1))}
          >
            ← PREV
          </button>
          <button
            className="nav-btn"
            disabled={flipped === TOTAL_SHEETS}
            onClick={() => setFlipped(f => Math.min(TOTAL_SHEETS, f + 1))}
          >
            NEXT →
          </button>
        </div>
      </div>
    </div>
  );
}
