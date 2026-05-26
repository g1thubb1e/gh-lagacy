import { apiFetch } from './apiClient';
import type {
  MyProfile,
  Repository,
  PageResponse,
  ContributionCalendar,
} from '../features/profile/types/profile';

type ApiResponse<T> = { status: string; message: string; data: T };

export const getMyProfile = () =>
  apiFetch<ApiResponse<MyProfile>>('/v1/profiles/me');

export const getMyRepositories = (page = 0, size = 6) =>
  apiFetch<ApiResponse<PageResponse<Repository>>>(
    `/v1/profiles/me/repositories?page=${page}&size=${size}`,
  );

export const getMyMostPopularRepository = () =>
  apiFetch<ApiResponse<Repository>>('/v1/profiles/me/repositories/most-popular');

export const getMyContributionCalendar = () =>
  apiFetch<ApiResponse<ContributionCalendar>>('/v1/profiles/me/contribution-calendar');
