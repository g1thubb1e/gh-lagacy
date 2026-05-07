import {
  CodexCoverPage,
  CodexStarGraphPage,
  CodexTechStackPage,
  CodexActivityPage,
  CodexContributorsPage,
  CodexIssuesPrsPage,
  CodexGitDiagramPage,
  CodexBackCoverPage
} from '../features/explorer/components/codex/CodexPages';

// You can eventually replace this with actual data fetched from the GitHub API.
// For now, this structure matches exactly what the Logbook expects.
export function getMockPages(repoName: string = "nova / renderer") {
  const [owner, name] = repoName.includes('/')
    ? repoName.split('/').map(s => s.trim())
    : ['nova', repoName.trim()];

  const mockData = {
    cover: {
      owner,
      name,
      description: "대기권 밖에서도 부드럽게 동작하는 경량 리액티브 렌더링 코어."
    },
    stars: {
      totalStars: "14.2k",
      delta: "+218 / 30D",
      points: [80.0, 79.5, 78.6, 77.2, 75.3, 72.8, 69.8, 66.2, 62.0, 57.2, 51.8, 45.9, 39.3, 32.2, 24.6, 16.5, 13.2, 12.5, 12.2, 12.1, 12.0, 12.0, 12.0, 12.0],
      milestones: [
        { label: "v1.0 발사 · 첫 1k 별 돌파", date: "+8M", val: "1,024" },
        { label: "HN 1면 노출", date: "+18M", val: "+2.8k" },
        { label: "v2.0 · 안정 궤도 진입", date: "+22M", val: "14.2k" }
      ]
    },
    tech: {
      languages: [
        { name: "TypeScript", pct: 62, color: "oklch(0.65 0.16 220)" },
        { name: "Rust", pct: 22, color: "oklch(0.65 0.16 20)" },
        { name: "Go", pct: 10, color: "oklch(0.65 0.16 180)" },
        { name: "C++", pct: 4, color: "oklch(0.65 0.16 140)" },
        { name: "GLSL", pct: 2, color: "oklch(0.65 0.16 280)" },
      ],
      dependencies: [
        { name: "react", ver: "18.3.1" },
        { name: "typescript", ver: "5.4" },
        { name: "vite", ver: "5.2" },
        { name: "vitest", ver: "1.4" },
        { name: "zod", ver: "3.22" },
        { name: "esbuild", ver: "0.20" }
      ]
    },
    activity: {
      lastCommit: "3.2 일 전",
      lastPush: "14 시간 전",
      commits90: "1,842",
      freq: "64 / 월",
      churn: { add: "+4,281", addPct: 74.5, del: "−1,465", delPct: 25.5 },
      heatmap: Array.from({ length: 182 }).map(() => Math.random())
    },
    contributors: {
      total: 5,
      active: 5,
      list: [
        { name: "soyun.oh", hue: 220, cnt: 842, rank: "#01", pct: 100 },
        { name: "minjae.k", hue: 30, cnt: 618, rank: "#02", pct: 73.4 },
        { name: "haneul.p", hue: 150, cnt: 412, rank: "#03", pct: 48.9 },
        { name: "junho.l", hue: 280, cnt: 284, rank: "#04", pct: 33.7 }
      ]
    },
    issuesPrs: {
      openIss: 3, closedIss: 2, issRate: "40%",
      openPr: 1, mergePr: 2, draftPr: 1,
      recentIss: [
        { id: "#482", title: "렌더 패스가 64k 삼각형 이상에서 드롭됨", time: "3일 전", status: "open" as const },
        { id: "#479", title: "메모리 누수 in signal subscription", time: "5일 전", status: "open" as const },
        { id: "#465", title: "타입 추론 실패 (Fragment 내부)", time: "2주 전", status: "closed" as const }
      ],
      recentPr: [
        { id: "#512", title: "feat: parallel reconciler for large trees", meta: "+842 −120", status: "open" as const },
        { id: "#508", title: "perf: inline style dedup", meta: "+64 −28", status: "merged" as const },
        { id: "#503", title: "chore: upgrade build toolchain", meta: "+420 −380", status: "draft" as const }
      ]
    },
    backCover: {
      owner,
      name
    }
  };

  return [
    <CodexCoverPage key="page-0" {...mockData.cover} />,
    <CodexStarGraphPage key="page-1" {...mockData.stars} />,
    <CodexTechStackPage key="page-2" {...mockData.tech} />,
    <CodexActivityPage key="page-3" {...mockData.activity} />,
    <CodexContributorsPage key="page-4" {...mockData.contributors} />,
    <CodexIssuesPrsPage key="page-5" {...mockData.issuesPrs} />,
    <CodexGitDiagramPage key="page-6" />,
    <CodexBackCoverPage key="page-7" {...mockData.backCover} />
  ];
}
