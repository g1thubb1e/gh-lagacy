import { apiFetch } from './apiClient';

export type Profile = {
  // 백엔드 명세 나오면 채우기
  [key: string]: unknown;
};

export const getMyProfile = () => apiFetch<Profile>('/v1/profiles/me');
