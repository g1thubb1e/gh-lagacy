import { useMutation } from '@tanstack/react-query';
import { parseGithubRepo } from '../../../api/explorerApi';
import { MOCK_API_RESPONSE } from '../../../api/mocks';
import type { GithubRepoParseRequest, GithubRepoParseData, ApiResponse } from '../../../types/github';

export const useParseRepo = (useMock = true) => {
  return useMutation<ApiResponse<GithubRepoParseData>, Error, GithubRepoParseRequest>({
    mutationFn: async (request: GithubRepoParseRequest) => {
      if (useMock) {
        // mock 데이터 반환
        return MOCK_API_RESPONSE;
      }
      // 실제 API 호출
      return parseGithubRepo(request);
    },
  });
};
