import { useQuery } from '@tanstack/react-query';
import { parseGithubRepo } from '../../../api/explorerApi';
import { MOCK_API_RESPONSE } from '../../../api/mocks';
import type { GithubRepoParseData, RepoData } from '../../../types/github';

/**
 * 원본 API 응답 데이터를 UI에서 사용하기 좋은 RepoData 구조로 변환합니다.
 */
const mapToRepoData = (data: GithubRepoParseData): RepoData => ({
  id: Math.random(),
  name: data.repo,
  full_name: data.fullName,
  description: data.description,
  language: data.primaryLanguage,
  stargazers_count: data.stars,
  forks_count: data.forks,
  open_issues_count: data.openIssueCount,
  // 3D 씬(토성 고리, 소행성 개수 등)에 사용될 파생 값들
  commits_count: data.stars + data.forks,
  contributors_count: Math.floor(Math.sqrt(data.forks) + 5),
  prs_count: Math.floor(data.openIssueCount * 0.4),
  parseData: data,
  total_lines: data.totalLineCount ?? Object.values(data.languages || {}).reduce((sum, val) => sum + val, 0),
});

/**
 * 익스플로러에서 사용할 GitHub 저장소 데이터를 가져오고 관리하는 훅입니다.
 * 로컬 개발을 위한 Mock 데이터와 실제 API 호출을 모두 지원합니다.
 * 
 * @param searchQuery 검색할 "owner/repo" 형식의 문자열
 * @param useMock true일 경우 백엔드 호출 대신 Mock 데이터를 반환
 */
export function useGithubData(searchQuery: string, useMock = false) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['github-repos', searchQuery, useMock],
    queryFn: async () => {
      let result;
      if (useMock) {
        // Mock 데이터를 위한 약간의 네트워크 지연 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, 800));
        result = [mapToRepoData(MOCK_API_RESPONSE.data)];
      } else {
        const parts = searchQuery.split('/');
        const owner = parts[0];
        const repo = parts[1] || '';

        if (!owner || !repo) {
          throw new Error('올바르지 않은 검색어 형식입니다. "owner/repo" 형식을 사용하세요.');
        }

        try {
          const response = await parseGithubRepo({ owner, repo });

          if (response.status === 'FAILURE') {
            throw new Error('존재하지 않는 레포지토리입니다.');
          }

          result = [mapToRepoData(response.data)];
        } catch (e: any) {
          const msg = e.message?.includes('404') || e.message?.includes('FAILURE') || e.message?.includes('400')
            ? '존재하지 않는 레포지토리입니다.'
            : '존재하지 않는 레포지토리입니다.';
          throw new Error(msg);
        }
      }

      try {
        sessionStorage.setItem(`github-repo-cache-${searchQuery}`, JSON.stringify(result));
      } catch (e) {
        console.error('Failed to save repo data to sessionStorage', e);
      }

      return result;
    },
    initialData: () => {
      if (!searchQuery) return undefined;
      try {
        const cached = sessionStorage.getItem(`github-repo-cache-${searchQuery}`);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (e) {
        console.error('Failed to parse cached repo data', e);
      }
      return undefined;
    },
    // Limit retries to 1 (total 2 attempts: 1 try + 1 retry) so it fails fast
    retry: 1,
    // 검색어가 유효할 때만(슬래시 포함) 요청 실행
    enabled: !!searchQuery && searchQuery.includes('/'),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    refetchOnWindowFocus: false,
  });

  return {
    data: data || [],
    loading: isLoading,
    error
  };
}
