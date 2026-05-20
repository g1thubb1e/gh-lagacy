export interface GithubRepoParseRequest {
  owner: string;
  repo: string;
}

export interface TreeFile {
  path: string;
  type: 'blob' | 'tree';
  size: number | null;
  extension: string | null;
}

export interface ReadmeInfo {
  path: string;
  content: string;
  encoding: string;
}

export interface ConfigFile {
  path: string;
  category: 'DEPENDENCY' | 'CI' | string;
}

export interface GithubRepoParseData {
  repoUuid: string;
  owner: string;
  repo: string;
  fullName: string;
  htmlUrl: string;
  description: string;
  defaultBranch: string;
  primaryLanguage: string;
  stars: number;
  forks: number;
  openIssueCount: number;
  openPullRequestCount: number;
  openIssueAndPullRequestCount: number;
  languages: Record<string, number>;
  treeTruncated: boolean;
  treeFiles: TreeFile[];
  readme: ReadmeInfo;
  configFiles: ConfigFile[];
  warnings: string[];
  parsedAt: string;
  totalLineCount?: number;
}

export interface ApiResponse<T> {
  status: 'SUCCESS' | 'FAILURE';
  message: string;
  data: T;
}

export interface RepoData {
  id: string;
  name: string;
  full_name: string;
  description: string;
  language: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  commits_count: number;
  contributors_count: number;
  prs_count?: number;
  parseData?: GithubRepoParseData;
  total_lines?: number;
}
