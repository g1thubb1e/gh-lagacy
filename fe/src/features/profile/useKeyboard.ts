// src/features/useKeyboard.ts

import { useRef, useEffect } from 'react';

interface Keys {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  space: boolean;
}

export default function useKeyboard() {
  const keys = useRef<Keys>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    space: false,
  });

  useEffect(() => {
    const keyMap: Record<string, keyof Keys> = {
      KeyW: 'forward',
      ArrowUp: 'forward',
      KeyS: 'backward',
      ArrowDown: 'backward',
      KeyA: 'left',
      ArrowLeft: 'left',
      KeyD: 'right',
      ArrowRight: 'right',
      Space: 'space',
    };

    const handleDown = (e: KeyboardEvent) => {
      const action = keyMap[e.code];
      if (action) keys.current[action] = true;
    };
    const handleUp = (e: KeyboardEvent) => {
      const action = keyMap[e.code];
      if (action) keys.current[action] = false;
    };

    window.addEventListener('keydown', handleDown);
    window.addEventListener('keyup', handleUp);
    return () => {
      window.removeEventListener('keydown', handleDown);
      window.removeEventListener('keyup', handleUp);
    };
  }, []);

  return keys;
}
