import { useState, useEffect } from 'react';
import { toast } from 'sonner';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export function useGithubDiagram(searchQuery: string) {
  const [diagram, setDiagram] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchQuery || !searchQuery.includes('/')) {
      setDiagram(null);
      setLoading(false);
      return;
    }

    const [owner, repo] = searchQuery.split('/');
    if (!owner || !repo) return;

    let eventSource: EventSource | null = null;
    let isCancelled = false;

    const startProcess = async () => {
      setLoading(true);
      setDiagram(null);

      // 1. Subscribe to SSE
      const sseUrl = `${API_BASE}/api/v1/github/${owner}/${repo}/sse`;
      eventSource = new EventSource(sseUrl, { withCredentials: true });

      eventSource.addEventListener('SNAPSHOT', (event) => {
        if (isCancelled) return;
        try {
          const data = JSON.parse(event.data);
          // Snapshot 수신 시 이미 완료된 작업 목록 확인
          if (Array.isArray(data) && data.includes('DIAGRAM')) {
             // 이미 완료되었다면 처리
          }
        } catch (e) {
          console.error('Failed to parse SSE snapshot', e);
        }
      });

      eventSource.addEventListener('STEP_STARTED', () => {
        // 실시간 처리 필요시 작성
      });

      eventSource.addEventListener('STEP_COMPLETED', (event) => {
        if (isCancelled) return;
        try {
          const data = JSON.parse(event.data);
          if (data.message === 'DIAGRAM') {
            setDiagram(data.diagram || data.data || JSON.stringify(data));
            setLoading(false);
            toast.success('다이어그램이 준비되었습니다.', {
              description: '로그북에서 확인하실 수 있습니다.'
            });
            if (eventSource) {
              eventSource.close();
            }
          }
        } catch (e) {
          console.error('Failed to parse SSE data', e);
        }
      });

      eventSource.onerror = () => {
        if (isCancelled) return;
        if (eventSource?.readyState === EventSource.CLOSED) {
          // connection closed
        }
      };

      // 2. Trigger generation
      try {
        const genRes = await fetch(`${API_BASE}/api/v1/github/${owner}/${repo}/generation`, {
          method: 'POST',
          headers: {
             'Content-Type': 'application/json',
          },
          credentials: 'include',
        });
        
        if (!genRes.ok) {
          if (genRes.status === 404) {
            toast.error('존재하지 않는 레포지토리입니다.');
          } else {
            toast.error('다이어그램 생성 요청에 실패했습니다.');
          }
          if (eventSource) eventSource.close();
          setLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          toast.error('네트워크 오류가 발생했습니다.');
          if (eventSource) eventSource.close();
          setLoading(false);
        }
      }
    };

    startProcess();

    return () => {
      isCancelled = true;
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [searchQuery]);

  return { diagram, loading };
}
