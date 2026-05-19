import { createPortal } from "react-dom";
import { useAiPanel } from "../hooks/useAiPanel";
import { AiPanel } from "./AiPanel";

interface Props {
  repoUuid?: string;
}

/** URL ?ai=open 감지 → body에 AiPanel 마운트. ExplorerPage 안에서만 사용. */
export function AiPanelPortal({ repoUuid }: Props) {
  const { isOpen, close } = useAiPanel();
  if (!isOpen) return null;
  return createPortal(
    <AiPanel onClose={close} repoUuid={repoUuid} />,
    document.body,
  );
}
