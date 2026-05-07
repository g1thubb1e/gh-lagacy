import { apiFetch } from './apiClient';
import type { GithubRepoParseRequest, GithubRepoParseData, ApiResponse } from '../types/github';

/**
 * GitHub 저장소 메타데이터를 가져오고 분석합니다.
 * 경로: /v1/github/repositories/parse
 */
export const parseGithubRepo = (request: GithubRepoParseRequest) =>
  apiFetch<ApiResponse<GithubRepoParseData>>('/v1/github/repositories/parse', {
    method: 'POST',
    body: JSON.stringify(request),
  });
