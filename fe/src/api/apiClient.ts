import { SessionExpiredError } from './errors';
import * as mocks from './mocks';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// 동시 호출 시 하나의 refresh promise를 공유
let refreshPromise: Promise<void> | null = null;

// 재귀 호출되면 안 되는 경로
const NO_RETRY_PATHS = ['/v1/auth/refresh', '/v1/auth/login', '/v1/auth/callback'];

async function refreshAccessToken(): Promise<void> {
  const res = await fetch(`${API_BASE}/v1/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });

  if (!res.ok) {
    throw new Error('Refresh failed');
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  // Mock Interceptor for Logbook Testing
  if (path.includes('/summary')) {
    return mocks.MOCK_LOGBOOK_SUMMARY as T;
  }
  if (path.includes('/files/search')) {
    return mocks.MOCK_LOGBOOK_SEARCH as T;
  }
  if (path.includes('/contents')) {
    return mocks.MOCK_LOGBOOK_CONTENT as T;
  }

  const doFetch = () =>
    fetch(`${API_BASE}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });

  let res;
  try {
    res = await doFetch();
  } catch (e) {
    console.error(`Network error when fetching ${path}:`, e);
    throw e;
  }

  // 401이고 재시도 가능한 경로일 때만 refresh 시도
  if (res.status === 401 && !NO_RETRY_PATHS.some((p) => path.startsWith(p))) {
    try {
      // 진행 중인 refresh가 있으면 그걸 기다리고, 없으면 새로 시작
      if (!refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      await refreshPromise;

      // refresh 성공 → 원 요청 재시도
      res = await doFetch();
    } catch {
      throw new SessionExpiredError();
    }
  }

  if (!res.ok) {
    const text = await res.text();
    if (text.trim().startsWith('<!doctype') || text.trim().startsWith('<html')) {
      throw new Error(`API ${res.status} error from ${path}: Received HTML instead of JSON. Check if backend is running.`);
    }
    throw new Error(`API ${res.status}: ${res.statusText} from ${path}`);
  }

  const contentType = res.headers.get('content-type');
  const text = await res.text();
  
  if (contentType && !contentType.includes('application/json')) {
    if (text.trim().startsWith('<!doctype') || text.trim().startsWith('<html')) {
      throw new Error(`Expected JSON but received HTML from ${path}. Check if the API endpoint exists.`);
    }
  }

  try {
    return text ? JSON.parse(text) : ({} as T);
  } catch (e) {
    console.error(`JSON parse error from ${path}. Text starts with: ${text.slice(0, 50)}`);
    throw e;
  }
}

export const __resetForTesting = () => {
  refreshPromise = null;
};

