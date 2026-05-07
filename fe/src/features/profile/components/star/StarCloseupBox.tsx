// src/features/profile/components/star/StarCloseupBox.tsx
import { useEffect, useState } from 'react';
import { Html } from '@react-three/drei';
import { useStarInteractionStore } from '../../stores/starInteractionStore';

interface Repo {
  name: string;
  description: string;
  url: string;
  language: string;
  stars: number;
  lastCommitAt: string;
  createdAt: string;
}

interface StarCloseupBoxProps {
  position: [number, number, number]; // 별 기준 상대 위치
  repo: Repo;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days < 1) return 'today';
  if (days < 30) return `${days}d ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

export default function StarCloseupBox({ position, repo }: StarCloseupBoxProps) {
  const exitCloseup = useStarInteractionStore((s) => s.exitCloseup);
  const isCloseupReady = useStarInteractionStore((s) => s.isCloseupReady);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isCloseupReady) {
      const timer = setTimeout(() => {
        setVisible(true);
      }, 100);
      return () => clearTimeout(timer);
    } else {
      setVisible(false);
    }
  }, [isCloseupReady]);

  return (
    <Html position={position} occlude={false} style={{ pointerEvents: visible ? 'auto' : 'none' }}>
      <div
        className={`relative w-[420px] bg-black/60 border-[3px] border-yellow-300 px-7 py-6 font-pixel text-yellow-300 transition-all duration-500 ${
          visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        style={{ boxShadow: '0 0 24px rgba(251, 251, 91, 0.3)' }}
      >
        {/* X 버튼 */}
        <button
          type="button"
          onClick={exitCloseup}
          className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center text-yellow-300 hover:text-yellow-100 hover:scale-110 transition cursor-pointer text-2xl leading-none"
          aria-label="close"
        >
          ×
        </button>

        {/* STAR NAME */}
        <div className="text-[11px] tracking-wider opacity-80 mb-1">STAR NAME:</div>
        <div className="text-[22px] mb-5 break-all">{repo.name}</div>

        {/* 구분선 */}
        <div className="border-t border-yellow-300/30 mb-4" />

        {/* 설명 */}
        <div className="text-[11px] leading-[1.6] opacity-90 mb-4">{repo.description}</div>

        {/* 메타 정보 그리드 */}
        <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-[10px] mb-5">
          <div>
            <div className="opacity-60 mb-0.5">LANGUAGE</div>
            <div>{repo.language}</div>
          </div>
          <div>
            <div className="opacity-60 mb-0.5">STARS</div>
            <div>★ {repo.stars.toLocaleString()}</div>
          </div>
          <div>
            <div className="opacity-60 mb-0.5">CREATED</div>
            <div>{formatDate(repo.createdAt)}</div>
          </div>
          <div>
            <div className="opacity-60 mb-0.5">LAST COMMIT</div>
            <div>{formatRelative(repo.lastCommitAt)}</div>
          </div>
        </div>

        {/* GitHub 링크 */}

        <a
          href={repo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center py-2.5 border-2 border-yellow-300 text-[11px] tracking-wider hover:bg-yellow-300 hover:text-black transition cursor-pointer"
        >
          {'>'} OPEN ON GITHUB
        </a>
      </div>
    </Html>
  );
}
