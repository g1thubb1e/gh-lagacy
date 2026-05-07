import { useQuery } from '@tanstack/react-query';
import { MOCK_API_RESPONSE } from '../../../api/mocks';
import type { RepoData } from '../../../types/github';

const mapToRepoData = (data: any): RepoData => ({
  id: Math.random(),
  name: data.repo,
  full_name: data.fullName,
  description: data.description,
  language: data.primaryLanguage,
  stargazers_count: data.stars,
  forks_count: data.forks,
  open_issues_count: data.openIssueCount,
  commits_count: Math.floor(data.stars * 0.5 + data.forks * 2),
  contributors_count: Math.floor(Math.sqrt(data.forks) + 5),
  prs_count: Math.floor(data.openIssueCount * 0.4),
  parseData: data,
});

export function useGithubData(searchQuery: string, useMock = true) {
  const { data, isLoading } = useQuery({
    queryKey: ['github-repos', searchQuery],
    queryFn: async () => {
      if (useMock) {
        return [mapToRepoData(MOCK_API_RESPONSE.data)];
      }
      throw new Error('백엔드 없음: mock만 사용하세요');
    },
    enabled: !!searchQuery && searchQuery.includes('/'),
    refetchOnWindowFocus: false,
  });

  return { data: data || [], loading: isLoading };
}
