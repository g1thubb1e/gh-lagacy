import { useCallback, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

/** URL ?ai=open 으로 패널 열림 상태를 관리. ESC 글로벌 리스너 포함. */
export function useAiPanel() {
  const [params, setParams] = useSearchParams();
  const isOpen = params.get("ai") === "open";

  const open = useCallback(() => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("ai", "open");
      return next;
    });
  }, [setParams]);

  const close = useCallback(() => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("ai");
      return next;
    });
  }, [setParams]);

  const toggle = useCallback(() => {
    isOpen ? close() : open();
  }, [isOpen, open, close]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      e.preventDefault();
      close();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, close]);

  return { isOpen, open, close, toggle };
}
