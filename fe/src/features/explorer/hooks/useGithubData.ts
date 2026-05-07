import { useQuery } from '@tanstack/react-query';
import { parseGithubRepo } from '../../../api/explorerApi';
import type { GithubRepoParseData, RepoData } from '../../../types/github';

const mapToRepoData = (data: GithubRepoParseData): RepoData => ({
  id: Math.random(),
  name: data.repo,
  full_name: data.fullName,
  description: data.description,
  language: data.primaryLanguage,
  stargazers_count: data.stars,
  forks_count: data.forks,
  open_issues_count: data.openIssueCount,
  // Calculating some "estimated" values based on other data for demo purposes
  commits_count: Math.floor(data.stars * 0.5 + data.forks * 2), 
  contributors_count: Math.floor(Math.sqrt(data.forks) + 5),
  prs_count: Math.floor(data.openIssueCount * 0.4),
  parseData: data,
});

export function useGithubData(searchQuery: string) {
  const { data, isLoading } = useQuery({
    queryKey: ['github-repos', searchQuery],
    queryFn: async () => {
      // Assuming searchQuery is in "owner/repo" format
      const parts = searchQuery.split('/');
      const owner = parts[0];
      const repo = parts[1] || '';

      if (!owner || !repo) {
        throw new Error('Invalid search query. Use "owner/repo" format.');
      }

      const response = await parseGithubRepo({ owner, repo });
      return [mapToRepoData(response.data)];
    },
    enabled: !!searchQuery && searchQuery.includes('/'),
    refetchOnWindowFocus: false,
  });

  return { data: data || [], loading: isLoading };
}
