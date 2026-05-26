import { useCallback, useRef, useState } from "react";
import type { MessagePart } from "../types/aiTypes";

export interface TypingState {
  msgIndex: number;
  charCount: number;
  isActive: boolean;
}

export function totalCharCount(parts: MessagePart[]): number {
  return parts.reduce((acc, p) => {
    if (p.type === "br" || p.type === "code") return acc + 1;
    return acc + (p.value?.length ?? 0);
  }, 0);
}

export function useTypingEffect() {
  const [typingIdx, setTypingIdx] = useState(-1);
  const [typingChars, setTypingChars] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTyping = useCallback(
    (msgIndex: number, totalChars: number, charsPerSecond = 22) => {
      if (timerRef.current) clearInterval(timerRef.current);
      setTypingIdx(msgIndex);
      setTypingChars(0);

      let n = 0;
      const interval = Math.max(8, 1000 / charsPerSecond);
      timerRef.current = setInterval(() => {
        n += 1;
        if (n >= totalChars) {
          clearInterval(timerRef.current!);
          timerRef.current = null;
          setTypingChars(totalChars);
          setTypingIdx(-1);
          return;
        }
        setTypingChars(n);
      }, interval);
    },
    [],
  );

  const reset = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setTypingIdx(-1);
    setTypingChars(0);
  }, []);

  return { typingIdx, typingChars, startTyping, reset };
}
