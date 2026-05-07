import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiFetch, __resetForTesting } from './apiClient';

beforeEach(() => {
  __resetForTesting();
  vi.stubGlobal('fetch', vi.fn());
});

describe('apiClient', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('200 응답이면 데이터를 반환한다', async () => {
    const mockData = { id: 1, name: 'test' };
    (fetch as any).mockResolvedValueOnce(new Response(JSON.stringify(mockData), { status: 200 }));

    const result = await apiFetch('/v1/profiles/me');
    expect(result).toEqual(mockData);
  });

  it('401 응답 시 refresh 후 원 요청을 재시도한다', async () => {
    const mockData = { id: 1, name: 'test' };
    (fetch as any)
      .mockResolvedValueOnce(new Response(null, { status: 401 })) // 첫 요청 401
      .mockResolvedValueOnce(new Response(null, { status: 201 })) // refresh 성공
      .mockResolvedValueOnce(new Response(JSON.stringify(mockData), { status: 200 })); // 재시도 성공

    const result = await apiFetch('/v1/profiles/me');

    expect(fetch).toHaveBeenCalledTimes(3);
    expect((fetch as any).mock.calls[1][0]).toContain('/v1/auth/refresh');
    expect(result).toEqual(mockData);
  });

  it('refresh도 실패하면 에러를 throw한다', async () => {
    (fetch as any)
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 })); // refresh도 실패

    await expect(apiFetch('/v1/profiles/me')).rejects.toThrow();
  });

  const ok = (data: unknown = {}) => new Response(JSON.stringify(data), { status: 200 });
  const refreshOk = () => new Response(null, { status: 201 });
  const unauthorized = () => new Response(null, { status: 401 });

  it('동시 다발 401 발생 시 refresh는 한 번만 호출된다', async () => {
    (fetch as any)
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(refreshOk())
      .mockResolvedValueOnce(ok())
      .mockResolvedValueOnce(ok())
      .mockResolvedValueOnce(ok());

    await Promise.all([apiFetch('/v1/profiles/me'), apiFetch('/v1/repos'), apiFetch('/v1/stars')]);

    const refreshCalls = (fetch as any).mock.calls.filter((call: any[]) => call[0].includes('/v1/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
  });

  it('refresh 엔드포인트 자체는 401이어도 재시도하지 않는다', async () => {
    (fetch as any).mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(apiFetch('/v1/auth/refresh', { method: 'POST' })).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1); // 재시도 없음
  });
});
