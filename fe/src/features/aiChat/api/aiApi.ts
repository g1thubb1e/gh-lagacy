import { streamSse, type SseEvent } from '../../../api/sseClient';

export type DoneMeta = {
  conversationUuid: string;
  repoUuid: string;
  intent?: string;
  sources?: unknown[];
  topNode?: string;
  keyNodes?: string[];
};

export type StreamHandlers = {
  onToken: (chunk: string) => void;
  onDone: (meta: DoneMeta) => void;
  onError?: (e: unknown) => void;
  signal?: AbortSignal;
};

function isDoneMeta(v: unknown): v is DoneMeta {
  return typeof v === 'object' && v !== null && 'conversationUuid' in v;
}

function makeEventHandler(handlers: StreamHandlers) {
  return (e: SseEvent) => {
    try {
      const parsed = JSON.parse(e.data) as { data: unknown };
      if (e.event === 'token') {
        const inner = parsed.data as { content?: string };
        if (inner?.content) handlers.onToken(inner.content);
      } else if (e.event === 'done') {
        if (isDoneMeta(parsed.data)) handlers.onDone(parsed.data);
      }
    } catch (err) {
      console.error('[SSE] JSON parse error:', err);
    }
  };
}

export function streamNewChat(
  args: { repoUuid: string; question: string },
  handlers: StreamHandlers,
): Promise<void> {
  return streamSse(
    '/v1/agent/conversations/query',
    {
      method: 'POST',
      body: JSON.stringify({ repoUuid: args.repoUuid, question: args.question }),
      signal: handlers.signal,
    },
    makeEventHandler(handlers),
  );
}

export function streamContinueChat(
  args: { conversationUuid: string; question: string },
  handlers: StreamHandlers,
): Promise<void> {
  return streamSse(
    `/v1/agent/conversations/${args.conversationUuid}/query`,
    {
      method: 'POST',
      body: JSON.stringify({ question: args.question }),
      signal: handlers.signal,
    },
    makeEventHandler(handlers),
  );
}
