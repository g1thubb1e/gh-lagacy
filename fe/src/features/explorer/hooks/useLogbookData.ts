import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../../api/apiClient';

export interface LogbookSummary {
  owner: string;
  repo: string;
  explanation: string;
}

export function useLogbookSummary(owner?: string, repo?: string) {
  return useQuery({
    queryKey: ['logbook-summary', owner, repo],
    queryFn: async () => {
      const res = await apiFetch<any>(`/v1/github/${owner}/${repo}/summary`);
      return res.data as LogbookSummary;
    },
    enabled: !!owner && !!repo,
    staleTime: 1000 * 60 * 5,
  });
}

export function useLogbookSearch(owner?: string, repo?: string, query?: string, ref?: string) {
  return useQuery({
    queryKey: ['logbook-search', owner, repo, query, ref],
    queryFn: async () => {
      let url = `/v1/github/repositories/${owner}/${repo}/files/search?query=${encodeURIComponent(query!)}`;
      if (ref) url += `&ref=${encodeURIComponent(ref)}`;
      const res = await apiFetch<any>(url);
      return res.data;
    },
    enabled: !!owner && !!repo && !!query,
  });
}

export function useLogbookContent(owner?: string, repo?: string, path?: string, ref?: string) {
  return useQuery({
    queryKey: ['logbook-content', owner, repo, path, ref],
    queryFn: async () => {
      let url = `/v1/github/repositories/${owner}/${repo}/contents?path=${encodeURIComponent(path!)}`;
      if (ref) url += `&ref=${encodeURIComponent(ref)}`;
      const res = await apiFetch<any>(url);
      return res.data;
    },
    enabled: !!owner && !!repo && !!path,
  });
}
