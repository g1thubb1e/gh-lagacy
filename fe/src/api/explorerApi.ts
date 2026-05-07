import { apiFetch } from './apiClient';
import type { GithubRepoParseRequest, GithubRepoParseData, ApiResponse } from '../types/github';

/**
 * Fetches and parses GitHub repository metadata.
 * Path: /v1/github/repositories/parse
 */
export const parseGithubRepo = (request: GithubRepoParseRequest) =>
  apiFetch<ApiResponse<GithubRepoParseData>>('/v1/github/repositories/parse', {
    method: 'POST',
    body: JSON.stringify(request),
  });
