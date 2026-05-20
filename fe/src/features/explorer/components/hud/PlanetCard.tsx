import { useState, useEffect } from 'react';
import { useKey } from '../../../../hooks/useKeyboard';
import type { RepoData } from '../../../../types/github';

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues' | null;

interface PlanetCardProps {
  repo: RepoData;
  selectedPart: SelectedPart;
  onSelectPart: (part: SelectedPart) => void;
  onLand?: () => void;
  onContinue?: () => void;
}

export function PlanetCard({
  repo,
  selectedPart,
  onSelectPart,
}: PlanetCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // If a part is selected from 3D scene, ensure card is expanded
  useEffect(() => {
    if (selectedPart && !isExpanded) {
      setIsExpanded(true);
    }
  }, [selectedPart]);

  // Handle ESC key to close/collapse the card
  useKey('Escape', () => {
    setIsExpanded(false);
    onSelectPart(null);
  }, isExpanded);

  const owner = repo.full_name?.split('/')[0] || "";
  const name = repo.name || "";

  const formatNum = (num: number) => num > 1000 ? (num / 1000).toFixed(1) + 'k' : String(num || 0);

  const parts = [
    { id: 'planet', label: 'Core', value: formatNum(repo.total_lines || 0), icon: '◈', desc: '행성 코어 (Lines of Code)' },
    { id: 'commits', label: 'Rings', value: formatNum(repo.commits_count), icon: '◎', desc: '토성의 고리 (Popularity)' },
    { id: 'prs', label: 'Pull Requests', value: formatNum(repo.prs_count || 0), icon: '⚹', desc: '소행성대 (Pull Requests)' },
    { id: 'issues', label: 'Issues', value: formatNum(repo.open_issues_count), icon: '☄', desc: '은빛 혜성 (Issues)' },
  ] as const;

  const renderDetail = () => {
    switch (selectedPart) {
      case 'planet':
        return (
          <div className="mt-4 p-4 bg-white/5 rounded-2xl border border-white/10 animate-[fade-in_0.3s_ease-out]">
            <h3 className="text-accent text-sm font-mono-jb mb-2">◈ 코어 분석</h3>
            <p className="text-[13px] text-text-dim leading-relaxed mb-2">
              이 행성의 중심핵은 총 {formatNum(repo.total_lines || 0)}줄의 코드로 이루어져 있습니다.
              주 사용 언어는 {repo.language || '알 수 없음'}이며, {repo.parseData?.defaultBranch || 'main'} 브랜치가 코어의 안정성을 지탱하고 있습니다.
            </p>
          </div>
        );
      case 'commits': {
        const total = (repo.stargazers_count || 0) + (repo.forks_count || 0);
        const starPercent = total > 0 ? ((repo.stargazers_count || 0) / total) * 100 : 0;
        const forkPercent = total > 0 ? ((repo.forks_count || 0) / total) * 100 : 0;

        return (
          <div className="mt-4 p-4 bg-white/5 rounded-2xl border border-white/10 animate-[fade-in_0.3s_ease-out] flex flex-col gap-3.5">
            <div>
              <h3 className="text-accent text-sm font-mono-jb mb-2">◎ 고리 분석</h3>
              <p className="text-[13px] text-text-dim leading-relaxed mb-2">
                행성을 둘러싼 거대한 고리는 관심과 성원이 모여 형성된 인기도 고리입니다.
                총 <strong>{formatNum(repo.commits_count)}</strong>개의 인기도 수치는 별(Stars)과 분기(Forks)의 중력이 결합하여 고리의 궤적을 유지하고 있음을 보여줍니다.
              </p>
            </div>

            {/* Visual Gauge Bar */}
            <div className="bg-white/5 p-3.5 rounded-xl border border-white/5 flex flex-col gap-2">
              <div className="flex justify-between items-center text-[11px] font-mono-jb">
                <span className="text-yellow-300/90 flex items-center gap-1">★ Stars: {formatNum(repo.stargazers_count)}</span>
                <span className="text-cyan-300/90 flex items-center gap-1">⑂ Forks: {formatNum(repo.forks_count)}</span>
              </div>
              
              {/* Ratio Gauge */}
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden flex">
                <div 
                  style={{ width: `${starPercent}%` }} 
                  className="h-full bg-linear-to-r from-yellow-400 to-amber-300 shadow-[0_0_8px_rgba(250,204,21,0.5)]"
                />
                <div 
                  style={{ width: `${forkPercent}%` }} 
                  className="h-full bg-linear-to-r from-cyan-400 to-teal-300 shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                />
              </div>

              {/* Ratios in % */}
              <div className="flex justify-between text-[9px] text-text-muted font-mono-jb opacity-85">
                <span>{starPercent.toFixed(1)}%</span>
                <span>{forkPercent.toFixed(1)}%</span>
              </div>
            </div>
          </div>
        );
      }
      case 'prs':
        return (
          <div className="mt-4 p-4 bg-white/5 rounded-2xl border border-white/10 animate-[fade-in_0.3s_ease-out]">
            <h3 className="text-accent text-sm font-mono-jb mb-2">⚹ 소행성대 분석</h3>
            <p className="text-[13px] text-text-dim leading-relaxed mb-2">
              {formatNum(repo.prs_count || 0)}개의 Pull Request 소행성들이 고리 바깥쪽에서 벨트를 이루며 돌고 있습니다.
              이 소행성들이 차례로 코어에 융합되면서 행성이 더욱 거대해집니다.
            </p>
          </div>
        );
      case 'issues':
        return (
          <div className="mt-4 p-4 bg-white/5 rounded-2xl border border-white/10 animate-[fade-in_0.3s_ease-out]">
            <h3 className="text-accent text-sm font-mono-jb mb-2">☄ 은빛 혜성 군락</h3>
            <p className="text-[13px] text-text-dim leading-relaxed mb-2">
              {formatNum(repo.open_issues_count)}개의 미해결 Issue들이 행성 외곽을 돌고 있습니다.
              행성 {repo.name}의 완벽한 안정성을 확보하기 위해 이 은빛 혜성들의 정밀한 수정과 정리가 필요합니다.
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className={`fixed z-20 flex flex-col bg-linear-to-br from-[rgba(35,38,71,0.55)] to-[rgba(18,19,42,0.55)] backdrop-blur-md shadow-neumorph-box transition-all duration-500 ease-out overflow-hidden ${isExpanded
        ? "top-20 left-8 w-[420px] max-h-[85vh] rounded-[24px] p-8 cursor-default overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border border-white/10"
        : "top-1/2 left-1/2 -translate-x-1/2 translate-y-[-240px] w-[300px] h-auto rounded-[20px] p-5 cursor-pointer animate-[card-float_6s_ease-in-out_infinite] hover:shadow-[0_0_40px_rgba(100,200,255,0.15)] hover:border-white/20 active:scale-[0.98] border border-transparent"
        }`}
      onClick={() => !isExpanded && setIsExpanded(true)}
    >
      {/* 접혀있을 때 카드 전체를 덮는 투명 클릭 레이어 (모든 데드존 방지) */}
      {!isExpanded && (
        <div
          className="absolute inset-0 z-100 cursor-pointer"
          onClick={(e) => {
            e.stopPropagation(); // 클릭 이벤트가 뒤쪽 3D 배경 등으로 빠져나가는 것 방지
            setIsExpanded(true);
          }}
        />
      )}
      {/* 닫기 버튼 */}
      <button
        className={`absolute top-5 right-5 w-8 h-8 rounded-full border-none bg-white/5 text-text-dim flex items-center justify-center transition-all duration-300 z-30 ${isExpanded
          ? "opacity-100 pointer-events-auto cursor-pointer hover:bg-white/10 hover:text-white"
          : "opacity-0 pointer-events-none"
          }`}
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded(false);
          onSelectPart(null); // Deselect when closing
        }}
      >
        ✕
      </button>

      <div className={`relative w-full h-full ${!isExpanded ? 'flex flex-col justify-center' : ''}`}>
        {/* ================= MINI VIEW ================= */}
        {!isExpanded && (
          <div className="w-full relative opacity-100 animate-[fade-in_0.3s_ease-out]">
            <div className="font-mono-jb text-[10px] tracking-widest text-accent mb-2 opacity-90">
              관측 대상
            </div>
            <div className="text-2xl font-light tracking-tight leading-snug">
              <span className="opacity-70">{owner}</span> / <span className="font-medium">{name}</span>
            </div>
            <div className="mt-3 font-mono-jb text-[10px] text-text-muted flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)] animate-pulse"></span>
              탭하여 자세히 보기
            </div>
          </div>
        )}

        {/* ================= FULL VIEW ================= */}
        {isExpanded && (
          <div className="w-full flex flex-col gap-6 animate-[fade-in_0.3s_ease-out]">
            {/* Repo Info */}
            <div className="flex flex-col gap-3">
              <h2 className="text-3xl font-light tracking-tight leading-tight m-0">
                <span className="text-text-muted">{owner}</span>
                <span className="text-text-muted"> / </span>
                <span className="font-medium">{name}</span>
              </h2>
            </div>

            {/* Stats Grid - 2x2 */}
            <div className="grid grid-cols-2 gap-3">
              {parts.map((p) => {
                const isSelected = selectedPart === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPart(isSelected ? null : p.id);
                    }}
                    className={`backdrop-blur-md rounded-2xl p-4 cursor-pointer transition-all duration-300 flex flex-col justify-between
                      ${isSelected
                        ? "bg-white/10 shadow-[inset_0_0_0_1px_var(--color-accent)] transform scale-[1.02]"
                        : "bg-white/5 shadow-neumorph-mark hover:bg-white/10 hover:-translate-y-0.5"
                      }`}
                  >
                    <div className={`font-mono-jb text-[10px] tracking-widest mb-2 flex items-center gap-1.5 transition-colors ${isSelected ? 'text-white' : 'text-text-muted'}`}>
                      <span className="text-accent">{p.icon}</span> {p.label}
                    </div>
                    <div className="flex items-baseline justify-between w-full">
                      <div className="text-2xl font-semibold tracking-tight">{p.value}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Detailed Info Section based on selection */}
            <div className="min-h-[120px] transition-all duration-300">
              {selectedPart ? renderDetail() : (
                <div className="mt-4 p-4 border border-dashed border-white/10 rounded-2xl flex items-center justify-center h-full opacity-50">
                  <span className="text-[12px] font-mono-jb text-text-muted tracking-wide text-center">
                    위의 항목을 선택하거나<br />우주 공간의 천체를 클릭하여<br />자세한 정보를 확인하세요.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
