import { createPortal } from "react-dom";
import { useAiPanel } from "../hooks/useAiPanel";
import { AiPanel } from "./AiPanel";

/** URL ?ai=open 감지 → body에 AiPanel 마운트. App.tsx 라우터 내부에 한 번 배치. */
export function AiPanelPortal() {
  const { isOpen, close } = useAiPanel();
  if (!isOpen) return null;
  return createPortal(<AiPanel onClose={close} />, document.body);
}
