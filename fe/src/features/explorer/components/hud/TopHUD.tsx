import { useState, useMemo } from 'react';
import type { RepoData } from '../../../../types/github';

interface HUDProps {
  repo: RepoData;
  repos: RepoData[];
  activeIdx: number;
  onWarp: (idx: number) => void;
  selectedPart: string | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onExecuteSearch: (q: string) => void;
  onReturn: () => void;
  isWarping: boolean;
}

export function TopHUD({ searchQuery, onSearchChange, onExecuteSearch, onReturn, repos, onWarp }: HUDProps) {
  const [searchFocus, setSearchFocus] = useState(false);

  const filteredRepos = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return repos;
    return repos.filter((r) => r.full_name.toLowerCase().includes(q));
  }, [searchQuery, repos]);

  const fmt = (n: number | undefined) => {
    if (n == null) return "0";
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(n);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-10 flex justify-between items-center gap-4 py-[18px] px-6 pointer-events-none">

      {/* Brand */}
      <div className="flex items-center gap-3.5 pointer-events-auto min-w-[200px]">
        <div className="w-10 h-10 grid place-items-center rounded-xl bg-(--surface) backdrop-blur-[14px] text-(--accent) shadow-(--shadow-tile)">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="12" cy="12" rx="10" ry="3" fill="none" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
            <circle cx="12" cy="12" r="1.4" fill="currentColor" />
          </svg>
        </div>
        <div className="flex flex-col gap-0.5">
          <div className="font-jetbrains text-[12px] tracking-[0.32em] text-(--text) font-semibold">SPACESCENE</div>
          <div className="font-jetbrains text-[10px] tracking-[0.18em] text-(--text-muted)">Repository Observatory · v0.4</div>
        </div>
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => { e.preventDefault(); if (searchQuery.trim()) onExecuteSearch(searchQuery); }}
        className={`pointer-events-auto flex items-center gap-2.5 h-11 px-3.5 rounded-xl text-(--text-muted) relative transition-all duration-300 flex-1 max-w-[520px] ${searchFocus ? 'bg-[oklch(0.2_0.04_220/0.7)] shadow-[inset_0_0_0_1px_oklch(0.78_0.14_220/0.45),0_0_36px_-8px_oklch(0.78_0.14_220/0.45)]' : 'bg-(--surface) backdrop-blur-[18px] shadow-(--shadow-tile)'}`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          className="flex-1 bg-transparent border-none outline-none text-(--text) font-inherit text-[13.5px] placeholder-[oklch(0.55_0.03_220)]"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onFocus={() => setSearchFocus(true)}
          onBlur={() => setTimeout(() => setSearchFocus(false), 150)}
          placeholder="좌표를 입력해 항성계를 검색…  e.g. vercel/next.js"
          spellCheck="false"
        />
        <kbd className="font-jetbrains text-[10px] py-[3px] px-[7px] rounded-md bg-[oklch(0.3_0.02_220/0.6)] text-(--text-dim) border border-[oklch(0.65_0.04_220/0.18)]">Enter</kbd>

        {searchFocus && searchQuery && (
          <div className="absolute top-[calc(100%+10px)] left-0 right-0 bg-[oklch(0.14_0.03_220/0.92)] backdrop-blur-xl rounded-xl p-2 flex flex-col gap-0.5 z-30 shadow-[inset_0_0_0_1px_oklch(0.65_0.04_220/0.18),0_24px_60px_-20px_rgba(0,0,0,0.7)]">
            {filteredRepos.length === 0 ? (
              <div className="p-[18px] text-center font-jetbrains text-[12px] text-(--text-muted)">관측 가능한 저장소가 없습니다</div>
            ) : (
              filteredRepos.map((r, i) => (
                <button
                  key={r.id}
                  className="grid grid-cols-[50px_1fr_auto] items-center gap-3 p-2.5 bg-transparent border-none rounded-lg text-(--text) text-left cursor-pointer font-inherit transition-colors duration-150 hover:bg-[oklch(0.7_0.05_220/0.08)]"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    onWarp(i);
                    onSearchChange("");
                  }}
                >
                  <span className="font-jetbrains text-[11px] text-(--accent) tracking-widest">0{i + 1}G</span>
                  <span className="text-[13.5px] font-medium">{r.full_name}</span>
                  <span className="font-jetbrains text-[11px] text-(--text-muted)">★ {fmt(r.stargazers_count)}</span>
                </button>
              ))
            )}
          </div>
        )}
      </form>

      {/* Status & Actions */}
      <div className="pointer-events-auto flex items-center justify-end gap-3 min-w-[200px]">
        {/* Live Telemetry */}
        <div className="flex items-center gap-2.5 h-11 px-3.5 bg-(--surface) backdrop-blur-[14px] rounded-xl shadow-(--shadow-tile) font-jetbrains text-[10.5px] tracking-[0.16em] whitespace-nowrap xl:flex">
          <span className="w-2 h-2 rounded-full bg-[oklch(0.78_0.16_145)] shadow-[0_0_12px_oklch(0.78_0.16_145)] animate-[pulse-dot_2.4s_ease-in-out_infinite]" />
          <span className="text-(--text-dim) hidden 2xl:inline">LIVE TELEMETRY</span>
          <span className="text-(--accent)">ORB 04</span>
        </div>

        {/* Back to search button */}
        <button
          className="flex items-center gap-2.5 h-11 px-4 whitespace-nowrap bg-linear-to-br from-[rgba(35,38,71,0.5)] to-[rgba(18,19,42,0.5)] backdrop-blur-md rounded-xl text-(--text-dim) cursor-pointer border-none font-jetbrains text-[11px] tracking-[0.15em] transition-colors hover:text-(--accent) shadow-(--shadow-tile)"
          onClick={onReturn}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
          우주로 돌아가기
        </button>
      </div>

    </header>
  );
}
