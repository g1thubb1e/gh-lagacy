import { SessionExpiredError } from './errors';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// apiClient.ts와 별도 refreshPromise — 추후 공통화 대상
let refreshPromise: Promise<void> | null = null;

async function refreshAccessToken(): Promise<void> {
  const res = await fetch(`${API_BASE}/v1/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Refresh failed');
}

export type SseEvent = { event: string; data: string };

export async function streamSse(
  path: string,
  init: RequestInit & { signal?: AbortSignal },
  onEvent: (e: SseEvent) => void,
): Promise<void> {
  const doFetch = () =>
    fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...init.headers,
      },
    });

  let res = await doFetch();

  if (res.status === 401) {
    try {
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      await refreshPromise;
      res = await doFetch();
    } catch {
      throw new SessionExpiredError();
    }
  }

  if (!res.ok) {
    throw new Error(`SSE ${res.status}: ${res.statusText} from ${path}`);
  }
  if (!res.body) {
    throw new Error(`SSE response body is null from ${path}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const blocks = buffer.split('\n\n');
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        if (!block.trim()) continue;

        let event = 'message';
        const dataLines: string[] = [];

        for (const line of block.split('\n')) {
          if (line.startsWith(':')) continue; // SSE keep-alive 주석
          if (line.startsWith('event:')) {
            event = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim());
          }
        }

        if (dataLines.length > 0) {
          onEvent({ event, data: dataLines.join('\n') });
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
