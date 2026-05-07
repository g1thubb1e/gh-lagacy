import { useMemo } from 'react';
import type { RepoData } from '../../../../types/github';

interface PRItem { id: number; title: string; author: string; state: string; age: string; }
interface IssueItem { id: number; severity: string; title: string; }
interface LangItem { name: string; pct: number; }

type AnalyzerData =
  | { kind: 'commits'; series: number[] }
  | { kind: 'prs'; items: PRItem[] }
  | { kind: 'issues'; items: IssueItem[] }
  | { kind: 'planet'; languages: LangItem[] };

export function Analyzer({ repo, selectedPart, hue = 220 }: { repo: RepoData, selectedPart: string | null, hue?: number }) {
  const data = useMemo<AnalyzerData | null>(() => {
    if (selectedPart === "commits") {
      const arr = [];
      // Use repo.id as seed for consistent look per repo
      let seed = repo.id * 10000;
      for (let i = 0; i < 26; i++) {
        seed = (seed * 9301 + 49297) % 233280;
        arr.push(0.2 + (seed / 233280) * 0.8);
      }
      return { kind: "commits", series: arr };
    }

    if (selectedPart === "prs") {
      // Generate some dynamic looking PRs based on repo name
      const prefixes = ["feat", "fix", "chore", "perf", "refactor"];
      const items: PRItem[] = Array.from({ length: 4 }).map((_, i) => ({
        id: 1000 + i + Math.floor(repo.id % 500),
        title: `${prefixes[i % prefixes.length]}(${repo.name.toLowerCase()}): dynamic update ${i + 1}`,
        author: ["user1", "dev_star", "astro_coder", "nebula"][i % 4],
        state: i === 1 || i === 3 ? "review" : "open",
        age: `${i + 1}h`,
      }));
      return { kind: "prs", items };
    }

    if (selectedPart === "issues") {
      const items: IssueItem[] = Array.from({ length: 3 }).map((_, i) => ({
        id: 5000 + i + Math.floor(repo.id % 200),
        severity: ["high", "med", "low"][i % 3],
        title: `Issue with ${repo.name} ${["deployment", "rendering", "api layer"][i % 3]}`,
      }));
      return { kind: "issues", items };
    }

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

  const fmt = (n: number | undefined) => {
    if (n == null) return "0";
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(n);
  };

  const isLong = data?.kind === 'prs' || data?.kind === 'issues';
  const containerClasses = `fixed right-6 z-10 w-[280px] xl:w-[240px] bg-(--surface) backdrop-blur-[22px] rounded-[18px] shadow-(--shadow-card) p-[16px_18px] flex flex-col gap-3 overflow-hidden transition-all duration-500 ease-out ${isLong
    ? "top-[350px] xl:top-[380px] bottom-[40px]"
    : "top-[420px] xl:top-[410px] bottom-[110px]"
    }`;

  if (!data) {
    return (
      <div className={containerClasses}>
        <div className="flex justify-between items-center font-jetbrains text-[10px] tracking-[0.22em] text-(--text-muted) pb-2.5 border-b border-(--line)">
          <span>OBSERVATORY</span>
          <span className="font-semibold">IDLE</span>
        </div>
        <div className="flex flex-col items-center justify-center gap-3.5 py-[18px] px-0 text-center text-(--text-muted) flex-1">
          <div className="text-[32px] animate-[spin_9s_linear_infinite]" style={{ color: `oklch(0.4 0.06 ${hue})` }}>◌</div>
          <div className="font-jetbrains text-[11px] leading-[1.7] tracking-[0.04em]">
            행성의 일부를 선택하면<br />
            여기에 정밀 관측 데이터가 표시됩니다.
          </div>
        </div>
      </div>
    );
  }

  const newLocal = "flex justify-between items-center font-jetbrains text-[10px] tracking-[0.22em] text-(--text-muted) pb-2.5 border-b border-(--line)";
  return (
    <div className={containerClasses}>
      <div className={newLocal}>
        <span>OBSERVATORY</span>
        <span className="text-(--accent) font-semibold">{(data.kind || "").toUpperCase()}</span>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto scrollbar-none flex-1">
        {data.kind === "commits" && (
          <>
            <div className="font-sans text-[13.5px] font-medium text-(--text)">고리 지층 · 최근 26주 커밋</div>
            <div className="grid grid-cols-[repeat(26,1fr)] gap-[2px] h-[60px] items-end">
              {data.series.map((v, i) => (
                <div key={i} className="w-full rounded-[2px] min-h-[4px]" style={{
                  height: `${v * 100}%`,
                  background: `linear-gradient(to top, oklch(0.4 0.06 ${hue}), oklch(0.78 0.14 ${hue}))`,
                }} />
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-(--line) mt-2">
              <div className="flex flex-col gap-0.5"><span className="font-jetbrains text-[9.5px] tracking-[0.16em] text-(--text-muted)">총 커밋</span><b className="font-sans text-[15px] font-medium text-(--text)">{fmt(repo.commits_count)}</b></div>
              <div className="flex flex-col gap-0.5"><span className="font-jetbrains text-[9.5px] tracking-[0.16em] text-(--text-muted)">주당 평균</span><b className="font-sans text-[15px] font-medium text-(--text)">{Math.round((repo.commits_count || 0) / 156)}</b></div>
              <div className="flex flex-col gap-0.5"><span className="font-jetbrains text-[9.5px] tracking-[0.16em] text-(--text-muted)">최근 활동</span><b className="font-sans text-[15px] font-medium text-(--text)">2시간 전</b></div>
            </div>
          </>
        )}

        {data.kind === "prs" && (
          <>
            <div className="font-sans text-[13.5px] font-medium text-(--text)">소행성대 · 활성 Pull Requests</div>
            <ul className="m-0 p-0 flex flex-col gap-2 list-none">
              {data.items.map((p) => (
                <li key={p.id} className="flex gap-2.5 items-start p-2.5 bg-[oklch(0.7_0.04_220/0.04)] rounded-[10px] border border-[oklch(0.65_0.04_220/0.1)]">
                  <span className={`font-jetbrains text-[9.5px] tracking-[0.12em] py-[3px] px-[6px] rounded-[4px] shrink-0 ${p.state === 'review' ? 'bg-[oklch(0.7_0.16_100/0.18)] text-[oklch(0.85_0.16_100)]' : 'bg-[oklch(0.7_0.05_220/0.18)] text-(--accent)'}`}>
                    {p.state === "review" ? "REVIEW" : "OPEN"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12.5px] font-medium leading-[1.4] text-wrap">{p.title}</div>
                    <div className="font-jetbrains text-[10px] text-(--text-muted) mt-[3px] tracking-[0.06em]">#{p.id} · @{p.author} · {p.age}</div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {data.kind === "issues" && (
          <>
            <div className="font-sans text-[13.5px] font-medium text-(--text)">붉은 소행성 · 미해결 Issues</div>
            <ul className="m-0 p-0 flex flex-col gap-2 list-none">
              {data.items.map((p) => (
                <li key={p.id} className="flex gap-2.5 items-start p-2.5 bg-[oklch(0.7_0.04_220/0.04)] rounded-[10px] border border-[oklch(0.65_0.04_220/0.1)]">
                  <span className={`w-2 h-2 rounded-full mt-[5px] shrink-0 ${p.severity === 'high' ? 'bg-(--danger) shadow-[0_0_10px_var(--danger)]' : p.severity === 'med' ? 'bg-[oklch(0.78_0.16_70)]' : 'bg-[oklch(0.6_0.04_220)]'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[12.5px] font-medium leading-[1.4] text-wrap">{p.title}</div>
                    <div className="font-jetbrains text-[10px] text-(--text-muted) mt-[3px] tracking-[0.06em]">#{p.id} · severity {p.severity}</div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {data.kind === "planet" && (
          <>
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
                  <span className="font-jetbrains text-[10.5px] text-(--text-muted)">{l.pct}%</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
