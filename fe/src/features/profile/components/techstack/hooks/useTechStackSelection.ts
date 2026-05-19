import { useState, useCallback } from 'react';

export function useTechStackSelection(initial: string[] = []) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));

  const toggle = useCallback((id: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const has = useCallback((id: string) => selected.has(id), [selected]);

  const setInitial = useCallback((ids: string[]) => {
    setSelected(new Set(ids));
  }, []);

  return { selected, toggle, has, size: selected.size, setInitial };
}
