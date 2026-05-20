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
  const { mode, prevMode, hasSession, minimize, close, setHasSession } = useAiPanel();
  const chat = useAiChat(repoUuid);

  useEffect(() => {
    const hasMsg = chat.messages.length > 0;
    if (hasMsg !== hasSession) {
      setHasSession(hasMsg);
    }
  }, [chat.messages.length, hasSession, setHasSession]);

  // closed 전환 시 애니메이션(300ms) 후 채팅 세션 리셋
  useEffect(() => {
    if (mode !== "closed") return;
    const t = setTimeout(() => chat.resetChat(), 350);
    return () => clearTimeout(t);
  }, [mode]);

  // 언마운트 시 상태 완전 초기화
  useEffect(() => {
    return () => {
      close();
      chat.resetChat();
    };
  }, [close]);

  return (
    <>
      <AiFab thinking={chat.thinking} />
      {createPortal(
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
          mode={mode}
          prevMode={prevMode}
        />,
        document.body
      )}
    </>
  );
}
