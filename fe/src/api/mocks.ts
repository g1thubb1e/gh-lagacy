import type { ApiResponse, GithubRepoParseData } from '../types/github';

export const MOCK_REPO_DATA: GithubRepoParseData = {
  owner: "facebook",
  repo: "react",
  fullName: "facebook/react",
  htmlUrl: "https://github.com/facebook/react",
  description: "The library for web and native user interfaces.",
  defaultBranch: "main",
  primaryLanguage: "JavaScript",
  stars: 238000,
  forks: 49000,
  openIssueCount: 1000,
  languages: {
    "JavaScript": 1000000,
    "TypeScript": 500000,
    "HTML": 100000,
    "CSS": 50000
  },
  treeTruncated: false,
  treeFiles: [
    {
      "path": "package.json",
      "type": "blob",
      "size": 1234,
      "extension": "json"
    },
    {
      "path": "packages",
      "type": "tree",
      "size": null,
      "extension": null
    },
    {
      "path": "src/React.js",
      "type": "blob",
      "size": 5678,
      "extension": "js"
    },
    {
      "path": "src/ReactDom.js",
      "type": "blob",
      "size": 9012,
      "extension": "js"
    }
  ],
  readme: {
    "path": "README.md",
    "content": "# React\n\nReact is a JavaScript library for building user interfaces.",
    "encoding": "base64"
  },
  configFiles: [
    {
      "path": "package.json",
      "category": "DEPENDENCY"
    },
    {
      "path": ".github/workflows/ci.yml",
      "category": "CI"
    },
    {
      "path": "tsconfig.json",
      "category": "CONFIG"
    }
  ],
  warnings: [],
  parsedAt: "2026-05-06T10:30:00"
};

export const MOCK_API_RESPONSE: ApiResponse<GithubRepoParseData> = {
  status: "SUCCESS",
  message: "요청이 성공했습니다.",
  data: MOCK_REPO_DATA
};
