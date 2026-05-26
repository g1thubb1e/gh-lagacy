import { useMemo } from 'react';
import type { RepoData } from '../../../../types/github';

interface LangItem { name: string; pct: number; }

type AnalyzerData = { kind: 'planet'; languages: LangItem[] };

export function Analyzer({ repo, selectedPart, hue = 220 }: { repo: RepoData, selectedPart: string | null, hue?: number }) {
  const data = useMemo<AnalyzerData | null>(() => {
    // Only planet (Core / Language stats) is valid. Other parts (commits, prs, issues) are omitted as mock data is disabled.
    if (selectedPart === "planet") {
      if (repo.parseData?.languages) {
        const langs = repo.parseData.languages;
        const totalBytes = Object.values(langs).reduce((a, b) => a + b, 0);
        const languageItems: LangItem[] = Object.entries(langs)
          .map(([name, bytes]) => ({
            name,
            pct: Math.round((bytes / totalBytes) * 100),
          }))
          .sort((a, b) => b.pct - a.pct)
          .slice(0, 5); // Show top 5

        return { kind: "planet", languages: languageItems };
      }

      // Fallback
      return {
        kind: "planet",
        languages: [
          { name: repo.language || "TypeScript", pct: 78 },
          { name: "Other", pct: 22 },
        ],
      };
    }
    return null;
  }, [selectedPart, repo.id, repo.name, repo.language, repo.parseData]);

  const containerClasses = `fixed right-6 z-10 w-[280px] xl:w-[240px] bg-(--surface) backdrop-blur-[22px] rounded-[18px] shadow-(--shadow-card) p-[16px_18px] flex flex-col gap-3 overflow-hidden transition-all duration-500 ease-out top-[420px] xl:top-[410px] bottom-[110px]`;

  if (!data) {
    return null; // Return null instead of drawing the idle spinner panel when no data or non-planet selected
  }

  const newLocal = "flex justify-between items-center font-mono-jb text-[10px] tracking-[0.22em] text-(--text-muted) pb-2.5 border-b border-(--line)";
  return (
    <div className={containerClasses}>
      <div className={newLocal}>
        <span>OBSERVATORY</span>
        <span className="text-(--accent) font-semibold">{(data.kind || "").toUpperCase()}</span>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto scrollbar-none flex-1">
        <div className="font-sans text-[13.5px] font-medium text-(--text)">코어 구성 · 언어 분포</div>
        <div className="flex h-[10px] rounded-[6px] overflow-hidden bg-[oklch(0.7_0.04_220/0.06)]">
          {data.languages.map((l, i) => (
            <div key={l.name} className="h-full" style={{
              width: l.pct + "%",
              background: `oklch(${0.55 + i * 0.07} 0.13 ${(hue + i * 28) % 360})`,
            }} title={`${l.name} ${l.pct}%`} />
          ))}
        </div>
        <ul className="m-0 p-0 list-none grid grid-cols-2 gap-[6px_16px]">
          {data.languages.map((l, i) => (
            <li key={l.name} className="flex items-center gap-2 text-[12px]">
              <span className="w-2 h-2 rounded-full shrink-0" style={{
                background: `oklch(${0.55 + i * 0.07} 0.13 ${(hue + i * 28) % 360})`,
              }} />
              <span className="flex-1 text-(--text-dim)">{l.name}</span>
              <span className="font-mono-jb text-[10.5px] text-(--text-muted)">{l.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
