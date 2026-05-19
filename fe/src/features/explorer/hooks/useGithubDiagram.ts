import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../../api/apiClient';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export function useGithubDiagram(searchQuery: string) {
  const [diagramReady, setDiagramReady] = useState(false);
  const queryClient = useQueryClient();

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
        } catch (err: any) {
          console.error('Failed to trigger generation via apiFetch', err);
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('401')) {
            toast.error('세션이 만료되었거나 권한이 없습니다. (401 Unauthorized)');
          } else if (msg.includes('403')) {
            toast.error('해당 레포지토리에 접근할 수 없습니다. (403 Forbidden)');
          } else if (msg.includes('404')) {
            toast.error('레포지토리를 찾을 수 없습니다. (404 Not Found)');
          } else if (msg.includes('500')) {
            toast.error('서버에서 파싱 중 오류가 발생했습니다. (500 Internal Server Error)');
          } else {
            toast.error(`데이터 생성 요청 실패: ${msg}`);
          }
        }
      };

      eventSource.addEventListener('SNAPSHOT', async (event) => {
        if (isCancelled || hasSnapshotFinishedCheck) return;
        hasSnapshotFinishedCheck = true;
        try {
          const data = JSON.parse(event.data);
          // Snapshot 수신 시 완료된 작업 목록에 DIAGRAM이 포함되어 있는지 확인
          const hasDiagram = Array.isArray(data) && (data.includes('DIAGRAM') || data.includes('다이어그램 생성 작업 완료'));
          const hasTechStack = Array.isArray(data) && (data.includes('TECH_STACK') || data.includes('테크 스택 작업 완료'));
          const hasExplanation = Array.isArray(data) && (data.includes('EXPLANATION') || data.includes('AI 요약 작업 완료'));

          if (hasTechStack) {
            queryClient.invalidateQueries({ queryKey: ['logbook-tech-stack', owner, repo] });
          }
          if (hasExplanation) {
            queryClient.invalidateQueries({ queryKey: ['logbook-summary', owner, repo] });
          }
          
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

          const isTechStackCompleted =
            message === 'TECH_STACK' ||
            message.includes('TECH_STACK') ||
            message.includes('테크스택') ||
            message.includes('테크 스택');

          const isExplanationCompleted =
            message === 'EXPLANATION' ||
            message.includes('EXPLANATION') ||
            message.includes('설명') ||
            message.includes('요약');

          if (isTechStackCompleted) {
            queryClient.invalidateQueries({ queryKey: ['logbook-tech-stack', owner, repo] });
            toast.success('테크 스택 분석이 완료되었습니다.');
          }

          if (isExplanationCompleted) {
            queryClient.invalidateQueries({ queryKey: ['logbook-summary', owner, repo] });
            toast.success('AI 요약 분석이 완료되었습니다.');
          }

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
          if (raw) {
            if (raw.includes('TECH_STACK') || raw.includes('테크스택') || raw.includes('테크 스택')) {
              queryClient.invalidateQueries({ queryKey: ['logbook-tech-stack', owner, repo] });
              toast.success('테크 스택 분석이 완료되었습니다.');
            }
            if (raw.includes('EXPLANATION') || raw.includes('설명') || raw.includes('요약')) {
              queryClient.invalidateQueries({ queryKey: ['logbook-summary', owner, repo] });
              toast.success('AI 요약 분석이 완료되었습니다.');
            }
            if (raw.includes('DIAGRAM') || raw.includes('다이어그램')) {
              setDiagramReady(true);
              toast.success('아키텍처 다이어그램이 준비되었습니다.');
              if (eventSource) eventSource.close();
            }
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
