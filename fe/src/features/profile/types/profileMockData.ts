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
  login: 'pixel-ninja',
  avatarUrl: null,
  bio: 'Fullstack Explorer',
  activeSince: 2018,
  thisYearContributions: 852,
  company: 'Tech Innovators Inc.',
  location: 'Seoul, KR',
  blog: 'dev.pixel-ninja.io',
};

export const MOCK_TECH_STACK: TechStackItem[] = [
  { name: 'React', color: '#61dafb' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'Vite', color: '#646cff' },
  { name: 'R3F', color: '#ff6a00' },
];
