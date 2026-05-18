import type { ApiResponse, GithubRepoParseData } from '../types/github';

export const MOCK_SMALL_REPO_DATA: GithubRepoParseData = {
    owner: "junior-dev",
    repo: "hello-world",
    fullName: "junior-dev/hello-world",
    htmlUrl: "https://github.com/junior-dev/hello-world",
    description: "Just a simple hello world project.",
    defaultBranch: "main",
    primaryLanguage: "JavaScript",
    stars: 3,
    forks: 0,
    openIssueCount: 1,
    languages: {
        "JavaScript": 120,
        "Markdown": 30
    },
    treeTruncated: false,
    treeFiles: [
        {
            path: "index.js",
            type: "blob",
            size: 45,
            extension: "js"
        },
        {
            path: "README.md",
            type: "blob",
            size: 80,
            extension: "md"
        }
    ],
    readme: {
        path: "README.md",
        content: "# Hello World\n\nThis is a tiny repo.",
        encoding: "base64"
    },
    configFiles: [
        {
            path: "package.json",
            category: "DEPENDENCY"
        }
    ],
    warnings: [],
    parsedAt: "2026-05-15T16:00:00"
};

export const MOCK_SMALL_API_RESPONSE: ApiResponse<GithubRepoParseData> = {
    status: "SUCCESS",
    message: "요청이 성공했습니다.",
    data: MOCK_SMALL_REPO_DATA
};
