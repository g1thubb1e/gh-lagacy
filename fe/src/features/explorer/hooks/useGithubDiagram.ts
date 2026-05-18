import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { apiFetch } from '../../../api/apiClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export function useGithubDiagram(searchQuery: string) {
  const [diagramReady, setDiagramReady] = useState(false);

  useEffect(() => {
    if (!searchQuery || !searchQuery.includes('/')) {
      setDiagramReady(false);
      return;
    }

    const [owner, repo] = searchQuery.split('/');
    if (!owner || !repo) return;

    let eventSource: EventSource | null = null;
    let isCancelled = false;
    let hasSnapshotFinishedCheck = false;

    const startProcess = async () => {
      // 1. Subscribe to SSE first to inspect snapshot cache state
      const sseUrl = `${API_BASE}/v1/github/${owner}/${repo}/sse`;
      eventSource = new EventSource(sseUrl, { withCredentials: true });

      const triggerGeneration = async () => {
        if (isCancelled) return;
        try {
          // apiFetch를 사용해 인증 및 세션 갱신을 안전하게 수행하며 백엔드 파싱/생성을 트리거합니다.
          await apiFetch(`/v1/github/${owner}/${repo}/generation`, {
            method: 'POST',
          });
        } catch (err) {
          console.error('Failed to trigger generation via apiFetch', err);
        }
      };

      eventSource.addEventListener('SNAPSHOT', async (event) => {
        if (isCancelled || hasSnapshotFinishedCheck) return;
        hasSnapshotFinishedCheck = true;
        try {
          const data = JSON.parse(event.data);
          // Snapshot 수신 시 완료된 작업 목록에 DIAGRAM이 포함되어 있는지 확인
          const hasDiagram = Array.isArray(data) && (data.includes('DIAGRAM') || data.includes('다이어그램 생성 작업 완료'));
          
          if (hasDiagram) {
            // [최적화 완료]: 이미 다이어그램이 성공적으로 캐시되어 있으므로 generation POST를 건너뛰고 완료 처리!
            setDiagramReady(true);
            if (eventSource) eventSource.close();
            return;
          }

          // 캐시가 없다면 비로소 POST /generation를 호출해 분석 시작
          await triggerGeneration();
        } catch (e) {
          console.error('Failed to parse SSE snapshot', e);
          await triggerGeneration();
        }
      });

      eventSource.addEventListener('STEP_STARTED', () => {
        // 실시간 처리 시작 필요시 활용
      });

      eventSource.addEventListener('STEP_COMPLETED', (event) => {
        if (isCancelled) return;
        try {
          const data = JSON.parse(event.data);
          let message = '';
          if (typeof data === 'string') {
            message = data;
          } else if (data && typeof data.message === 'string') {
            message = data.message;
          }

          const isDiagramCompleted = 
            message === 'DIAGRAM' ||
            message === '다이어그램 생성 작업 완료' ||
            message.includes('DIAGRAM') ||
            message.includes('다이어그램');

          if (isDiagramCompleted) {
            setDiagramReady(true);
            toast.success('아키텍처 다이어그램이 준비되었습니다.');
            if (eventSource) {
              eventSource.close();
            }
          }
        } catch (e) {
          // JSON 파싱이 되지 않는 평문 문자열일 경우 직접 매칭 체크
          const raw = event.data;
          if (raw && (raw.includes('DIAGRAM') || raw.includes('다이어그램'))) {
            setDiagramReady(true);
            toast.success('아키텍처 다이어그램이 준비되었습니다.');
            if (eventSource) eventSource.close();
          }
        }
      });

      eventSource.onerror = () => {
        if (isCancelled) return;
        // 네트워크 끊김 등으로 SNAPSHOT을 받지 못했다면 강제 예외 트리거
        if (!hasSnapshotFinishedCheck) {
          hasSnapshotFinishedCheck = true;
          triggerGeneration();
        }
      };
    };

    startProcess();

    return () => {
      isCancelled = true;
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [searchQuery]);

  return { diagramReady };
}
