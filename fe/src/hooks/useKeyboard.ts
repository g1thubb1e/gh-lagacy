import { useRef, useEffect } from 'react';
import { useInputLockStore } from '../features/profile/stores/inputLockStore';

interface Keys {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  space: boolean;
}

/**
 * Hook for polling keyboard state (movement keys)
 * Returns a ref to the keys state.
 */
export function useKeyboard() {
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
      if (useInputLockStore.getState().locked) return;
      const action = keyMap[e.code];
      if (action) keys.current[action] = true;
    };
    const handleUp = (e: KeyboardEvent) => {
      if (useInputLockStore.getState().locked) {
        (Object.keys(keys.current) as (keyof Keys)[]).forEach((k) => { keys.current[k] = false; });
        return;
      }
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

/**
 * Hook for listening to a specific key event.
 * @param key The key to listen for (e.g., 'Escape')
 * @param callback The callback to execute on key down
 * @param active Whether the listener should be active
 */
export function useKey(key: string, callback: (e: KeyboardEvent) => void, active: boolean = true) {
  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === key) {
        callback(e);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, callback, active]);
}

// Default export for backward compatibility with movement hook
export default useKeyboard;
