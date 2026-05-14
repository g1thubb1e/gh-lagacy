import { useEffect, useState } from 'react';
import { Html } from '@react-three/drei';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';

interface Repo {
  name: string;
  description: string;
  url: string;
  language: string;
  stars: number;
  lastCommitAt: string;
  createdAt: string;
}

interface RepoListCloseupBoxProps {
  position: [number, number, number];
  repos: Repo[];
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3776ab',
  Java: '#b07219',
  Go: '#00add8',
  Rust: '#dea584',
  CSS: '#563d7c',
  HTML: '#e34c26',
  'C++': '#f34b7d',
  C: '#555555',
};

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days < 1) return 'today';
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export default function RepoListCloseupBox({ position, repos }: RepoListCloseupBoxProps) {
  const exitCloseup = useRepoListInteractionStore((s) => s.exitCloseup);
  const isCloseupReady = useRepoListInteractionStore((s) => s.isCloseupReady);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isCloseupReady) {
      const timer = setTimeout(() => setVisible(true), 100);
      return () => clearTimeout(timer);
    } else {
      setVisible(false);
    }
  }, [isCloseupReady]);

  return (
    <Html position={position} occlude={false} style={{ pointerEvents: visible ? 'auto' : 'none' }}>
      <div
        className={`relative w-[480px] bg-black/80 border-[3px] border-cyan-400 px-6 py-5 font-pixel text-cyan-300 transition-all duration-500 ${
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        style={{ boxShadow: '0 0 28px rgba(0, 255, 255, 0.25)' }}
      >
        {/* X 버튼 */}
        <button
          type="button"
          onClick={exitCloseup}
          className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center text-cyan-400 hover:text-cyan-100 hover:scale-110 transition cursor-pointer text-2xl leading-none"
          aria-label="close"
        >
          ×
        </button>

        {/* 헤더 */}
        <div className="text-[11px] tracking-wider opacity-70 mb-1">GITHUB PROFILE</div>
        <div className="text-[18px] mb-1 tracking-wider">
          REPOSITORIES <span className="text-[13px] opacity-60">({repos.length}개)</span>
        </div>

        {/* 구분선 */}
        <div className="border-t border-cyan-400/30 mb-3" />

        {/* 스크롤 가능한 리스트 */}
        <div
          className="flex flex-col gap-2 overflow-y-auto pr-1"
          style={{
            maxHeight: '320px',
            scrollbarWidth: 'thin',
            scrollbarColor: 'rgba(0,255,255,0.3) transparent',
          }}
        >
          {repos.map((repo) => (
            <div
              key={repo.name}
              onClick={() => window.open(repo.url, '_blank')}
              className="p-3 border border-cyan-400/20 hover:border-cyan-400/70 hover:bg-cyan-400/5 cursor-pointer transition-all duration-200 group"
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="text-[13px] text-cyan-200 group-hover:text-cyan-100 truncate">
                  {repo.name}
                </div>
                <div className="text-[10px] opacity-50 whitespace-nowrap shrink-0">
                  {formatRelative(repo.lastCommitAt)}
                </div>
              </div>

              {repo.description && (
                <div className="text-[10px] opacity-60 mb-2 leading-relaxed line-clamp-2">
                  {repo.description}
                </div>
              )}

              <div className="flex items-center gap-3 text-[9px] opacity-60">
                {repo.language && (
                  <span className="flex items-center gap-1">
                    <span
                      className="inline-block w-2 h-2 rounded-full"
                      style={{ backgroundColor: LANG_COLORS[repo.language] ?? '#888' }}
                    />
                    {repo.language}
                  </span>
                )}
                <span>★ {repo.stars.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>

        {/* 푸터 힌트 */}
        <div className="mt-4 pt-3 border-t border-cyan-400/20 text-[9px] opacity-40 text-center tracking-wider">
          [E] / [ESC] TO CLOSE · CLICK TO OPEN ON GITHUB
        </div>
      </div>
    </Html>
  );
}
