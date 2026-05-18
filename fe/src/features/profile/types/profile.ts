export interface MyProfile {
  username: string;
  name: string | null;
  githubAvatarUrl: string;
  type: 'User' | 'Organization' | string;
  company: string | null;
  blog: string;
  location: string | null;
  email: string | null;
  bio: string | null;
  publicReposCount: number;
  createdAt: string; // ISO datetime
  thisYearContributions: number;
}

export interface Repository {
  githubRepoId: number;
  username: string;
  repoName: string;
  description: string | null;
  htmlUrl: string;
  language: string | null;
  stargazerCnt: number;
  createdAt: string;
  updatedAt: string;
}

export interface PageResponse<T> {
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;
  content: T[];
}

export type ContributionLevel =
  | 'NONE'
  | 'FIRST_QUARTILE'
  | 'SECOND_QUARTILE'
  | 'THIRD_QUARTILE'
  | 'FOURTH_QUARTILE';

export interface ContributionDay {
  contributionDate: string; // YYYY-MM-DD
  contributionCnt: number;
  contributionLevel: ContributionLevel;
}

export interface ContributionCalendar {
  username: string;
  totalContributions: number;
  days: ContributionDay[];
}
