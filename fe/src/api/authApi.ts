import { apiFetch } from './apiClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

type ApiResponse = {
  status: 'SUCCESS' | 'FAIL';
  message: string;
};

export const getGitHubLoginUrl = () => `${API_BASE}/v1/auth/login`;

export const logout = () => apiFetch<ApiResponse>('/v1/auth/logout', { method: 'DELETE' });
