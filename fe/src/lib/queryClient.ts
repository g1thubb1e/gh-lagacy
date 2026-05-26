import { QueryClient, QueryCache } from '@tanstack/react-query';
import { toast } from 'sonner';
import { toFriendlyErrorMessage } from '../utils/github';

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      // 다이어그램 노드 선택을 통한 파일 내용 조회(logbook-content)나 다이어그램(logbook-diagram) 같이
      // 이미 화면상에 상세 에러 혹은 미지원 피드백이 표시되는 쿼리들은 글로벌 에러 토스트를 생략합니다.
      const errorMessage = error instanceof Error ? error.message : String(error);
      if (
        errorMessage.includes('/contents') ||
        errorMessage.includes('/diagram')
      ) {
        return;
      }

      const qKey = query?.queryKey || (query as any)?.options?.queryKey;
      if (
        Array.isArray(qKey) &&
        (qKey[0] === 'logbook-content' || qKey[0] === 'logbook-diagram')
      ) {
        return;
      }

      toast.error(toFriendlyErrorMessage(errorMessage));
    },
  }),
});
