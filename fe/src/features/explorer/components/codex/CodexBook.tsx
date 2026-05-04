import React, { useState, useEffect } from 'react';

export interface CodexBookProps {
  pages: React.ReactNode[];
}

export function CodexBook({ pages }: CodexBookProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Ensure even number of pages, min 2 pages (base left and right)
  let validPages = [...pages];
  if (validPages.length === 0) validPages = [<div key="b1"/>, <div key="b2"/>];
  if (validPages.length % 2 !== 0) validPages.push(<div key="blank" />);

  // pages[0] = base left, pages[pages.length-1] = base right
  const baseLeft = validPages[0];
  const baseRight = validPages[validPages.length - 1];

  // The rest are grouped into sheets.
  // Sheets are: 1&2, 3&4, etc. up to length-2
  const sheetPages = validPages.slice(1, validPages.length - 1);
  const sheetCount = sheetPages.length / 2;

  const totalSpreads = sheetCount + 1;

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentPage < sheetCount) setCurrentPage(prev => prev + 1);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentPage > 0) setCurrentPage(prev => prev - 1);
  };

  return (
    <>
      {/* Book Icon */}
      <div className="codex-book" onClick={() => setIsOpen(true)}>
        <div className="cover">
          <div className="spine"></div>
          <div className="emblem">STAT</div>
          <div className="title-strip">CODEX</div>
        </div>
      </div>

      {/* Book Modal */}
      <div
        className={`codex-modal ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(false)}
      >
        <div className="codex-spread" onClick={(e) => e.stopPropagation()}>
          <button className="codex-close" onClick={() => setIsOpen(false)}>✕</button>
          <div className="book">
            <div className="book-half left">
              <div className="absolute inset-0 px-11 py-10 overflow-hidden">
                {baseLeft}
              </div>
            </div>
            <div className="book-half right">
              <div className="absolute inset-0 px-11 py-10 overflow-hidden">
                {baseRight}
              </div>
            </div>
            <div id="bookSheets">
              {Array.from({ length: sheetCount }).map((_, i) => {
                const isFlipped = i < currentPage;
                // z-index logic from JS:
                // if flipped: z-index = i + 1
                // else: z-index = sheetCount - i + 100
                const zIndex = isFlipped ? i + 1 : sheetCount - i + 100;
                return (
                  <div
                    key={i}
                    className={`sheet ${isFlipped ? 'flipped' : ''}`}
                    style={{ zIndex }}
                  >
                    <div className="face front">
                      {sheetPages[i * 2]}
                    </div>
                    <div className="face back">
                      {sheetPages[i * 2 + 1]}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="book-spine-shadow"></div>
          </div>
          <div className="book-nav">
            <button aria-label="이전 페이지" onClick={handlePrev} disabled={currentPage === 0}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <div className="pager">{currentPage + 1} / {totalSpreads}</div>
            <button aria-label="다음 페이지" onClick={handleNext} disabled={currentPage === sheetCount}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
