import { useEffect } from 'react';
import { Html } from '@react-three/drei';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import { useDevControls } from '../../../../hooks/useDevControls';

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
  repos: Repo[];
  isContentLoaded: boolean;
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

export default function RepoListCloseupBox({ repos, isContentLoaded }: RepoListCloseupBoxProps) {
  const exitCloseup = useRepoListInteractionStore((s) => s.exitCloseup);
  const visible = isContentLoaded;

  const dev = useDevControls('RepoList CloseupBox', {
    boxX: { value: 0.03, min: -5, max: 5, step: 0.1 },
    boxY: { value: 0, min: -3, max: 3, step: 0.1 },
    boxZ: { value: 0.05, min: -3, max: 3, step: 0.01 }, // 패널 바로 앞
    scale: { value: 1, min: 0.001, max: 2, step: 0.0001 },
  });

  return (
    <Html
      transform
      distanceFactor={1}
      position={[dev.boxX, dev.boxY, dev.boxZ]}
      rotation={[0, 0.5, 0]}
      scale={dev.scale}
      occlude={false}
      style={{ pointerEvents: visible ? 'auto' : 'none' }}
    >
      <div
        className={`relative bg-black/80 border-[3px] border-cyan-400 px-6 py-5 font-pixel text-cyan-300 transition-all duration-300 ease-out flex flex-col ${
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        }`}
        style={{
          width: '440px',
          height: '600px',
          boxShadow: '0 0 28px rgba(0, 255, 255, 0.25)',
        }}
      >
        {/* 넓은 클릭 영역을 가진 투명 버튼 래퍼 */}
        <button
          type="button"
          onClick={exitCloseup}
          className="absolute top-0 right-0 w-14 h-14 cursor-pointer group z-10"
          aria-label="close"
        >
          {/* 시각적인 X 아이콘 */}
          <div className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-cyan-400 group-hover:text-cyan-100 group-hover:scale-125 transition-all duration-200 text-3xl">
            <span className="leading-none">×</span>
          </div>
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
          className="flex flex-col gap-2 overflow-y-auto pr-1 flex-1 min-h-0"
          style={{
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
                <div className="text-[13px] text-cyan-200 group-hover:text-cyan-100 truncate">{repo.name}</div>
                <div className="text-[10px] opacity-50 whitespace-nowrap shrink-0">
                  {formatRelative(repo.lastCommitAt)}
                </div>
              </div>

              {repo.description && (
                <div className="text-[10px] opacity-60 mb-2 leading-relaxed line-clamp-2">{repo.description}</div>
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
