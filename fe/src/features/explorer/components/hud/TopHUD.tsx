import { useNavigate } from 'react-router-dom';
import type { RepoData } from '../../../../types/github';

interface HUDProps {
  repo?: RepoData;
  repos?: RepoData[];
  activeIdx?: number;
  onWarp?: (idx: number) => void;
  selectedPart?: string | null;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onExecuteSearch?: (q: string) => void;
  onReturn: () => void;
  isWarping?: boolean;
}

export function TopHUD({ onReturn }: HUDProps) {
  const navigate = useNavigate();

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
          <div className="font-display text-[12px] tracking-[0.32em] text-(--text) font-semibold">GITHUBBLE</div>
          <div className="font-mono-jb text-[10px] tracking-[0.18em] text-(--text-muted)">Repository Observatory · v1.0</div>
        </div>
      </div>

      {/* Status & Actions */}
      <div className="pointer-events-auto flex items-center justify-end gap-3 min-w-[200px]">
        {/* Back to Profile button */}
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

        {/* Back to search button */}
        <button
          className="flex items-center gap-2.5 h-11 px-4 whitespace-nowrap bg-linear-to-br from-[rgba(35,38,71,0.5)] to-[rgba(18,19,42,0.5)] backdrop-blur-md rounded-xl text-(--text-dim) cursor-pointer border-none font-mono-jb text-[11px] tracking-[0.15em] transition-colors hover:text-(--accent) shadow-(--shadow-tile)"
          onClick={onReturn}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></svg>
          우주로 돌아가기
        </button>
      </div>

    </header>
  );
}
