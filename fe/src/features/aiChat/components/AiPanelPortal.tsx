import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useAiPanel } from "../hooks/useAiPanel";
import { useAiChat } from "../hooks/useAiChat";
import { AiPanel } from "./AiPanel";
import { AiFab } from "./AiFab";

interface Props {
  repoName?: string;
  repoUuid?: string;
}

export function AiPanelPortal({ repoName, repoUuid }: Props) {
  const { mode, hasSession, minimize, close, setHasSession } = useAiPanel();
  const chat = useAiChat(repoUuid);

  // 메시지 존재 여부에 따라 hasSession 상태 동기화
  useEffect(() => {
    const hasMsg = chat.messages.length > 0;
    if (hasMsg !== hasSession) {
      setHasSession(hasMsg);
    }
  }, [chat.messages.length, hasSession, setHasSession]);

  // closed일 때 채팅 세션 완전 리셋
  useEffect(() => {
    if (mode === "closed") {
      chat.resetChat();
    }
  }, [mode]);

  // 컴포넌트(ExplorerPage) 언마운트 시 상태 완전 초기화
  useEffect(() => {
    return () => {
      close();
      chat.resetChat();
    };
  }, [close]);

  const isMounted = mode === "open" || mode === "minimized";

  return (
    <>
      <AiFab />
      {isMounted &&
        createPortal(
          <div
            style={{
              visibility: mode === "minimized" ? "hidden" : "visible",
              pointerEvents: mode === "minimized" ? "none" : "auto",
            }}
          >
            <AiPanel
              messages={chat.messages}
              thinking={chat.thinking}
              typingIdx={chat.typingIdx}
              typingChars={chat.typingChars}
              streamingIdx={chat.streamingIdx}
              sendMessage={chat.sendMessage}
              onMinimize={minimize}
              onClose={close}
              repoName={repoName}
              visible={mode === "open"}
            />
          </div>,
          document.body
        )}
    </>
  );
}
