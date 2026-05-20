import { apiFetch } from '../../../../../api/apiClient';
import type { Stack } from '../types/techStackTypes';

type ApiResponse<T> = { status: string; message: string; data: T };

export const getAllTechStacks = async (): Promise<Stack[]> => {
  const res = await apiFetch<ApiResponse<Stack[]>>('/v1/profiles/tech-stacks');
  return res.data;
};

export const getMyTechStacks = async (): Promise<Stack[]> => {
  const res = await apiFetch<ApiResponse<Stack[]>>('/v1/profiles/me/tech-stacks');
  return res.data;
};

export const updateMyTechStacks = async (techStackUuids: string[]): Promise<Stack[]> => {
  const res = await apiFetch<ApiResponse<Stack[]>>('/v1/profiles/me/tech-stacks', {
    method: 'PUT',
    body: JSON.stringify({ techStackUuids }),
  });
  return res.data;
};
