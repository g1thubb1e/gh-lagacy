import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { parseGithubRepo } from '../../../../utils/github';
import { useExplorerOverlayState } from '../../hooks/useExplorerOverlayState';

interface RepoExplorerOverlayProps {
  onSearch: (query: string) => void;
  isSearching: boolean;
  searchComplete: boolean; // Tells us when data is ready and we can reveal the planet
  onReveal: () => void;
  isReturning?: boolean;
  onReturnComplete?: () => void;
  externalSearchQuery?: string;
  initialHidden?: boolean;
}

export function RepoExplorerOverlay({ 
  onSearch, 
  searchComplete, 
  onReveal, 
  isReturning, 
  onReturnComplete, 
  externalSearchQuery, 
  isSearching, 
  initialHidden = false 
}: RepoExplorerOverlayProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const { uiState, loadingName, triggerSearch } = useExplorerOverlayState({
    searchComplete,
    onReveal,
    isReturning,
    onReturnComplete,
    externalSearchQuery,
    isSearching,
    initialHidden
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    const parsed = parseGithubRepo(trimmed);
    if (!parsed) {
      toast.error('올바른 GitHub 저장소 형식이 아니에요. "owner/repo" 또는 "github.com/owner/repo" 형식으로 입력해주세요!');
      return;
    }

    const formattedQuery = `${parsed.owner}/${parsed.repo}`;
    triggerSearch(formattedQuery);
    onSearch(formattedQuery);
  };

  const handleChipClick = (q: string) => {
    const parsed = parseGithubRepo(q);
    if (!parsed) return;
    const formattedQuery = `${parsed.owner}/${parsed.repo}`;

    setQuery(formattedQuery);
    triggerSearch(formattedQuery);
    onSearch(formattedQuery);
  };

  // Derived states for CSS classes
  const isSearchVisible = uiState === 'search';
  const isLoadingVisible = uiState === 'loading';
  const isWipeIn = uiState === 'wiping-in';
  const isWipeOut = uiState === 'wiping-out';
  const isHidden = uiState === 'hidden';

  if (isHidden) return null; // Fully removed from DOM when done

  const suggestions = [
    'facebook/react',
    'mrdoob/three.js',
    'vercel/next.js',
    'tailwindlabs/tailwindcss'
  ];

  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {/* Nebulae Backgrounds */}
      <div className={`nebula-glow nebula-1 ${!isSearchVisible && !isLoadingVisible ? 'clearing' : ''}`} />
      <div className={`nebula-glow nebula-2 ${!isSearchVisible && !isLoadingVisible ? 'clearing' : ''}`} />
      <div className={`nebula-glow nebula-3 ${!isSearchVisible && !isLoadingVisible ? 'clearing' : ''}`} />

      {/* Telescope Vignette Overlay */}
      <div
        className="absolute inset-0 z-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at center, transparent min(290px, 35vw), rgba(0, 0, 0, 0.75) min(295px, 36vw), rgba(0, 0, 0, 0.98) min(320px, 40vw), #000000 100%)',
          transform: isSearchVisible ? 'scale(1)' : 'scale(4.5)',
          opacity: isSearchVisible ? 1 : 0,
          transition: 'transform 1400ms cubic-bezier(0.25, 1, 0.3, 1), opacity 1200ms ease-in-out',
        }}
      />

      {/* Telescope Eyepiece & Reticle Interface */}
      <div
        className="absolute inset-0 z-10 pointer-events-none flex items-center justify-center"
        style={{
          transform: isSearchVisible ? 'scale(1)' : 'scale(4.5)',
          opacity: isSearchVisible ? 1 : 0,
          transition: 'transform 1400ms cubic-bezier(0.25, 1, 0.3, 1), opacity 1200ms ease-in-out',
        }}
      >
        {/* Eyepiece Inner Rim */}
        <div
          className="absolute rounded-full border border-white/15 shadow-[0_0_20px_rgba(255,255,255,0.03),inset_0_0_20px_rgba(255,255,255,0.03)]"
          style={{
            width: 'calc(min(290px, 35vw) * 2)',
            height: 'calc(min(290px, 35vw) * 2)',
          }}
        />
        {/* Eyepiece Outer Rim Border */}
        <div
          className="absolute rounded-full border border-white/5"
          style={{
            width: 'calc(min(295px, 36vw) * 2)',
            height: 'calc(min(295px, 36vw) * 2)',
          }}
        />

        {/* Reticle Fine Outer Ticks */}
        <div className="absolute w-[10px] h-[1px] bg-white/20 -translate-x-[calc(min(290px,35vw)-5px)]" style={{ left: '50%' }} />
        <div className="absolute w-[10px] h-[1px] bg-white/20 translate-x-[calc(min(290px,35vw)-15px)]" style={{ left: '50%' }} />
        <div className="absolute w-[1px] h-[10px] bg-white/20 -translate-y-[calc(min(290px,35vw)-5px)]" style={{ top: '50%' }} />
        <div className="absolute w-[1px] h-[10px] bg-white/20 translate-y-[calc(min(290px,35vw)-15px)]" style={{ top: '50%' }} />

        {/* Reticle Central Guidelines (extremely subtle, short line anchors) */}
        <div className="absolute w-4 h-[1px] bg-white/10" />
        <div className="absolute h-4 w-[1px] bg-white/10" />

        {/* Inner concentric ring guide */}
        <div
          className="absolute rounded-full border border-dashed border-white/5"
          style={{
            width: 'calc(min(180px, 22vw) * 2)',
            height: 'calc(min(180px, 22vw) * 2)',
          }}
        />

        {/* Monospace telemetry data overlays on the rim */}
        <div
          className="absolute font-mono-jb text-[9px] tracking-[0.25em] text-white/30 uppercase select-none"
          style={{
            transform: 'translateY(calc(-1 * min(290px, 35vw) + 16px))',
          }}
        >
          FOV: 0.5° // MAG: 40X
        </div>
        <div
          className="absolute font-mono-jb text-[8px] tracking-[0.18em] text-white/20 select-none"
          style={{
            transform: 'translateY(calc(min(290px, 35vw) - 18px))',
          }}
        >
          RA 14H 29M / DEC -62°15'
        </div>
      </div>

      {/* Circle Wipe Overlay */}
      <div className={`circle-wipe ${isWipeIn || isWipeOut ? 'in' : ''} ${isWipeOut ? 'out' : ''}`} />

      {/* Search Scene */}
      <div className={`ui-scene transition-opacity duration-300 ${!isSearchVisible ? 'opacity-0 pointer-events-none' : 'pointer-events-auto'}`}>
        {/* Back to Profile button */}
        <div className="absolute top-[18px] right-6 z-30 pointer-events-auto">
          <button
            className="flex items-center gap-2.5 h-11 px-4 whitespace-nowrap bg-linear-to-br from-[rgba(35,38,71,0.5)] to-[rgba(18,19,42,0.5)] backdrop-blur-md rounded-xl text-(--text-dim) cursor-pointer border-none font-mono-jb text-[11px] tracking-[0.15em] transition-colors hover:text-(--accent) shadow-(--shadow-tile)"
            onClick={() => navigate('/profile')}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            프로필로 돌아가기
          </button>
        </div>

        <div className="w-[min(620px,90vw)] flex flex-col items-center gap-8 py-10">
          {/* Brand */}
          <div className="flex flex-col items-center gap-3 mb-1">
            <div className="w-[52px] h-[52px] rounded-full bg-linear-to-br from-(--surface-hi) to-(--surface-lo) shadow-neumorph-mark flex items-center justify-center relative">
              <div className="w-[18px] h-[18px] rounded-full bg-(--accent) shadow-[0_0_14px_var(--accent-glow),inset_-2px_-2px_3px_rgba(0,0,0,0.3)] z-10" />
              <div className="absolute w-[34px] h-[34px] rounded-full border border-[oklch(0.78_0.14_220/0.3)] animate-[orbit-ring_10s_linear_infinite]" />
            </div>
            <div className="font-display text-[13px] tracking-[0.35em] font-medium text-(--text-dim) pl-[0.35em]">
              GITHUBBLE
            </div>
          </div>

          {/* Headline */}
          <div className="text-center">
            <div className="font-pixel-eng text-[11px] tracking-[0.25em] text-(--accent) mb-3.5 opacity-85">
              레포 탐험 · v1.0
            </div>
            <h1 className="text-[40px] font-light tracking-[-0.02em] leading-[1.15] text-balance">
              깃허브 <em className="not-italic font-semibold text-gradient">우주</em>를<br />탐험해보세요
            </h1>
            <p className="mt-3 text-[14px] text-(--text-dim) tracking-[0.01em]">
              모든 프로젝트는 하나의 행성이에요.
            </p>
          </div>

          {/* Search Box */}
          <form
            onSubmit={handleFormSubmit}
            className="w-full bg-linear-to-br from-[rgba(35,38,71,0.25)] to-[rgba(18,19,42,0.25)] backdrop-blur-[14px] rounded-[26px] p-2 shadow-neumorph-box flex items-center gap-1 transition-shadow duration-300 focus-within:shadow-neumorph-focus"
          >
            <div className="w-12 h-12 flex items-center justify-center text-(--text-dim) shrink-0">
              <Search className="w-5 h-5" />
            </div>
            <input
              type="text"
              className="flex-1 bg-transparent border-none outline-none font-inherit text-[16px] text-(--text) py-3.5 px-1 tracking-[0.01em] placeholder:text-(--text-muted) focus:ring-0"
              placeholder="탐험할 레포를 검색하세요"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              disabled={!isSearchVisible}
              spellCheck="false"
              autoComplete="off"
            />
            <button
              type="submit"
              className="w-[54px] h-[54px] rounded-[18px] border-none bg-linear-to-br from-[rgba(35,38,71,0.8)] to-[rgba(18,19,42,0.8)] shadow-neumorph-btn text-(--accent) cursor-pointer flex items-center justify-center transition-all duration-150 shrink-0 hover:text-white hover:shadow-neumorph-btn-hover active:shadow-neumorph-btn-active"
              aria-label="관측 시작"
              disabled={!isSearchVisible}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </button>
          </form>

          {/* Suggestions */}
          <div className="flex flex-wrap gap-2.5 justify-center max-w-[560px]">
            {suggestions.map((repo) => (
              <button
                key={repo}
                type="button"
                className="bg-linear-to-br from-[rgba(35,38,71,0.2)] to-[rgba(18,19,42,0.2)] backdrop-blur-[10px] border-none rounded-full py-[9px] px-4 font-pretendard text-[12px] text-(--text-dim) cursor-pointer shadow-neumorph-chip transition-all duration-200 flex items-center gap-2 hover:text-(--text) hover:-translate-y-px active:shadow-neumorph-chip-active"
                onClick={() => handleChipClick(repo)}
                disabled={!isSearchVisible}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-(--accent) shadow-[0_0_6px_var(--accent-glow)]" />
                {repo}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Loading Scene */}
      <div className={`ui-scene transition-opacity duration-300 ${!isLoadingVisible ? 'opacity-0 pointer-events-none' : 'pointer-events-auto'}`}>
        <div className="relative w-[280px] h-[280px] flex items-center justify-center shrink-0">
          <div className="absolute inset-0 rounded-full shadow-neumorph-loading bg-linear-to-br from-[rgba(35,38,71,0.35)] to-[rgba(18,19,42,0.35)] backdrop-blur-sm" />
          {isLoadingVisible && (
            <div className="absolute inset-0 rounded-full border border-[oklch(0.78_0.14_220/0.15)] animate-[halo-pulse_2.4s_ease-out_infinite]" />
          )}
          {isLoadingVisible && (
            <div className="absolute inset-4 rounded-full border border-dashed border-[oklch(0.78_0.14_220/0.4)] animate-[ring-spin_8s_linear_infinite]">
              <div className="absolute -top-1 left-1/2 w-[7px] h-[7px] rounded-full bg-(--accent) shadow-[0_0_10px_var(--accent-glow)] -translate-x-1/2" />
            </div>
          )}
          {isLoadingVisible && (
            <div className="w-[12px] h-[12px] rounded-full bg-[radial-gradient(circle_at_35%_35%,oklch(0.85_0.12_220),oklch(0.55_0.16_240))] shadow-[0_0_18px_var(--accent-glow)] animate-[orb-grow_2.4s_ease-in-out_forwards]" />
          )}
          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-16 text-center w-[400px]">
            <div className="font-mono-jb text-[11px] tracking-[0.3em] text-(--accent) mb-2.5 opacity-85">
              · 레포 탐색 중 ·
            </div>
            <div className="text-[18px] font-medium tracking-[0.01em] mb-5 text-(--text)">
              {loadingName}
            </div>
            <div className="mx-auto w-full h-[2px] bg-[rgba(255,255,255,0.08)] rounded-[2px] overflow-hidden flex justify-center">
              {isLoadingVisible && (
                <div className="w-0 h-full bg-(--accent) shadow-[0_0_10px_var(--accent-glow)] animate-[progress_2.4s_ease-in_forwards]" />
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
