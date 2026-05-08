import { useState, useEffect } from 'react';
import useKeyboard from '../../../hooks/useKeyboard';

/**
 * WASD/Arrow 키 입력 여부를 boolean으로 반환.
 * 100ms 폴링으로 keys ref 변화를 추적한다.
 */
export default function useIsMoving(): boolean {
  const keys = useKeyboard();
  const [isMoving, setIsMoving] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const k = keys.current;
      const moving = k.forward || k.backward || k.left || k.right;
      setIsMoving((prev) => (prev !== moving ? moving : prev));
    }, 100);
    return () => clearInterval(interval);
  }, [keys]);

  return isMoving;
}
