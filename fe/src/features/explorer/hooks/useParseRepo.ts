import { useMutation } from '@tanstack/react-query';
import { parseGithubRepo } from '../../../api/explorerApi';
import type { GithubRepoParseRequest, GithubRepoParseData, ApiResponse } from '../../../types/github';

/**
 * Hook to parse a GitHub repository using the backend API.
 * Uses a mutation because it's typically triggered by a search action.
 */
export const useParseRepo = () => {
  return useMutation<ApiResponse<GithubRepoParseData>, Error, GithubRepoParseRequest>({
    mutationFn: (request: GithubRepoParseRequest) => parseGithubRepo(request),
  });
};
