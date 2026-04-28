export interface UserProfile {
  login: string;
  avatarUrl: string | null;
  bio: string;
  activeSince: number;
  thisYearContributions: number;
  company: string | null;
  location: string | null;
  blog: string | null;
}

export interface TechStackItem {
  name: string;
  color: string;
}

export const MOCK_USER_PROFILE: UserProfile = {
  login: 'road-erased',
  avatarUrl: null,
  bio: 'FRONTEND DEV',
  activeSince: 2021,
  thisYearContributions: 1284,
  company: '롯데이노베이트',
  location: '서울',
  blog: 'blog.naver/kim_astro',
};

export const MOCK_TECH_STACK: TechStackItem[] = [
  { name: 'React', color: '#61dafb' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'Vite', color: '#646cff' },
  { name: 'R3F', color: '#ff6a00' },
];
