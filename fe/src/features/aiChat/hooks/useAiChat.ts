import { useCallback, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { Message } from '../types/aiTypes';
import { streamNewChat, streamContinueChat, type DoneMeta } from '../api/aiApi';

function nowHHMM(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useAiChat(repoUuid = '', initialMessages: Message[] = []) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [conversationUuid, setConversationUuid] = useState<string | null>(null);
  const [sources, setSources] = useState<unknown[]>([]);
  const [topNode, setTopNode] = useState<string | undefined>();
  const [keyNodes, setKeyNodes] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const convUuidRef = useRef<string | null>(null);

  const sendMessage = useCallback(
    (question: string) => {
      abortRef.current?.abort();

      const controller = new AbortController();
      abortRef.current = controller;

      const userMsg: Message = {
        id: makeId(),
        role: 'user',
        time: nowHHMM(),
        parts: [{ type: 'text', value: question }],
      };
      const assistantMsgId = makeId();
      const assistantMsg: Message = {
        id: assistantMsgId,
        role: 'ai',
        time: nowHHMM(),
        parts: [{ type: 'text', value: '' }],
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsStreaming(true);

      const onToken = (chunk: string) => {
        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id !== assistantMsgId) return msg;
            const cur = msg.parts[0];
            const curContent = cur.type !== 'br' ? cur.value : '';
            return { ...msg, parts: [{ type: 'text' as const, value: curContent + chunk }] };
          }),
        );
      };

      const onDone = (meta: DoneMeta) => {
        convUuidRef.current = meta.conversationUuid;
        setConversationUuid(meta.conversationUuid);
        setSources(meta.sources ?? []);
        setTopNode(meta.topNode);
        setKeyNodes(meta.keyNodes ?? []);
        setIsStreaming(false);
        abortRef.current = null;
      };

      const onError = (e: unknown) => {
        if ((e as Error)?.name === 'AbortError') return;
        toast.error('연결 오류. 잠시 후 다시 시도해 주세요.');
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? { ...msg, parts: [{ type: 'dim' as const, value: '// 연결 오류. 잠시 후 다시 시도해 주세요.' }] }
              : msg,
          ),
        );
        setIsStreaming(false);
        abortRef.current = null;
      };

      // convUuidRef로 클로저 문제 없이 현재 conversationUuid 참조
      const currentConvUuid = convUuidRef.current;
      const streamFn = currentConvUuid
        ? streamContinueChat(
            { conversationUuid: currentConvUuid, question },
            { onToken, onDone, onError, signal: controller.signal },
          )
        : streamNewChat(
            { repoUuid, question },
            { onToken, onDone, onError, signal: controller.signal },
          );

      streamFn.catch(onError);
    },
    [repoUuid],
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const resetChat = useCallback((initialMsgs: Message[] = []) => {
    abortRef.current?.abort();
    abortRef.current = null;
    convUuidRef.current = null;
    setMessages(initialMsgs);
    setIsStreaming(false);
    setConversationUuid(null);
    setSources([]);
    setTopNode(undefined);
    setKeyNodes([]);
  }, []);

  return {
    messages,
    thinking: isStreaming,
    typingIdx: -1,
    typingChars: 0,
    // 현재 스트리밍 중인 메시지 인덱스 (없으면 -1)
    streamingIdx: isStreaming ? messages.length - 1 : -1,
    sendMessage,
    cancel,
    resetChat,
    reset: resetChat,
    conversationUuid,
    sources,
    topNode,
    keyNodes,
  };
}
