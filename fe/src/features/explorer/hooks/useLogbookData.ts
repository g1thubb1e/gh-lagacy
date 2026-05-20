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

export interface TechStackItem {
  techStackUuid: string;
  name: string;
  iconUrl: string;
  color: string;
}

export function useLogbookTechStack(owner?: string, repo?: string) {
  const normalizedOwner = owner?.toLowerCase();
  const normalizedRepo = repo?.toLowerCase();
  return useQuery({
    queryKey: ['logbook-tech-stack', owner, repo],
    queryFn: async () => {
      const res = await apiFetch<any>(`/v1/github/${normalizedOwner}/${normalizedRepo}/tech-stack`);
      if (res.status === 'SUCCESS' && Array.isArray(res.data)) {
        return res.data as TechStackItem[];
      }
      return [] as TechStackItem[];
    },
    enabled: !!owner && !!repo,
    staleTime: 1000 * 60 * 5,
  });
}

export function useLogbookSearch(owner?: string, repo?: string, query?: string, ref?: string) {
  const normalizedOwner = owner?.toLowerCase();
  const normalizedRepo = repo?.toLowerCase();
  return useQuery({
    queryKey: ['logbook-search', owner, repo, query, ref],
    queryFn: async () => {
      let url = `/v1/github/repositories/${normalizedOwner}/${normalizedRepo}/files/search?query=${encodeURIComponent(query!)}`;
      if (ref) url += `&ref=${encodeURIComponent(ref)}`;
      const res = await apiFetch<any>(url);
      return res.data;
    },
    enabled: !!owner && !!repo && !!query,
  });
}

export function useLogbookContent(owner?: string, repo?: string, path?: string, ref?: string) {
  const normalizedOwner = owner?.toLowerCase();
  const normalizedRepo = repo?.toLowerCase();
  return useQuery({
    queryKey: ['logbook-content', owner, repo, path, ref],
    queryFn: async () => {
      try {
        let url = `/v1/github/repositories/${normalizedOwner}/${normalizedRepo}/contents?path=${encodeURIComponent(path!)}`;
        if (ref) url += `&ref=${encodeURIComponent(ref)}`;
        const res = await apiFetch<any>(url);
        return res.data;
      } catch (err) {
        console.warn('Failed to fetch file content in useLogbookContent:', err);
        return { error: true };
      }
    },
    enabled: !!owner && !!repo && !!path,
  });
}

export function useLogbookDiagram(owner?: string, repo?: string, enabled = false) {
  const normalizedOwner = owner?.toLowerCase();
  const normalizedRepo = repo?.toLowerCase();
  return useQuery({
    queryKey: ['logbook-diagram', owner, repo],
    queryFn: async () => {
      const res = await apiFetch<any>(`/v1/github/${normalizedOwner}/${normalizedRepo}/diagram`);
      let fetchedDiagram: string | null = null;
      if (res) {
        if (res.status === 'SUCCESS' || res.status === 'success') {
          if (typeof res.data === 'string') fetchedDiagram = res.data;
          else if (res.data && typeof res.data.diagram === 'string') fetchedDiagram = res.data.diagram;
          else if (res.data && typeof res.data.data === 'string') fetchedDiagram = res.data.data;
        }
        if (!fetchedDiagram) {
          fetchedDiagram = typeof res.diagram === 'string' ? res.diagram : res.data;
        }
      }
      const trimmed = fetchedDiagram?.trim();
      if (trimmed && (
        trimmed.startsWith('graph') ||
        trimmed.startsWith('flowchart') ||
        trimmed.startsWith('sequenceDiagram') ||
        trimmed.startsWith('classDiagram') ||
        trimmed.startsWith('stateDiagram') ||
        trimmed.startsWith('erDiagram')
      )) {
        return fetchedDiagram;
      }
      throw new Error('Invalid diagram format');
    },
    enabled: !!owner && !!repo && enabled,
    staleTime: 1000 * 60 * 15, // Cache for 15 mins
    retry: 1,
  });
}
