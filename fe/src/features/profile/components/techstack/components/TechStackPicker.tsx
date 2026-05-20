import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import type { Stack } from '../types/techStackTypes';
import { StackChip } from './StackChip';
import { useInputLockStore } from '../../../stores/inputLockStore';

interface TechStackPickerProps {
  stacks: Stack[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
}

export function TechStackPicker({ stacks, selectedIds, onToggle }: TechStackPickerProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stacks;
    return stacks.filter(s => s.name.toLowerCase().includes(q));
  }, [stacks, query]);

  return (
    <>
      <div className="relative mb-[10px]">
        <span className="absolute left-[10px] top-1/2 -translate-y-1/2 text-accent-purple inline-flex pointer-events-none">
          <Search size={14} strokeWidth={1.75} />
        </span>
        <input
          type="text"
          spellCheck="false"
          placeholder="search... (e.g. react)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => useInputLockStore.getState().lock()}
          onBlur={() => useInputLockStore.getState().unlock()}
          className="w-full bg-bg-darkest border border-border-purple rounded-[5px] py-[9px] pr-[12px] pl-[34px] text-text-primary font-mono text-[12px] outline-none transition-all duration-150 placeholder:text-text-muted focus:border-accent-purple focus:shadow-[0_0_0_3px_rgba(127,119,221,0.12)]"
        />
        {query && (
          <button
            className="absolute right-[8px] top-1/2 -translate-y-1/2 bg-transparent border-none text-text-secondary font-mono text-[10px] cursor-pointer px-[6px] py-[4px] rounded-[3px] hover:text-accent-purple hover:bg-[rgba(127,119,221,0.08)]"
            onClick={() => setQuery("")}
            aria-label="검색어 지우기"
          >
            ESC
          </button>
        )}
      </div>

      <div
        className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-[6px] max-h-[170px] overflow-y-auto py-2 pr-1 border-y border-border-purple-soft [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[rgba(127,119,221,0.25)] [&::-webkit-scrollbar-thumb]:rounded-[4px] hover:[&::-webkit-scrollbar-thumb]:bg-[rgba(127,119,221,0.4)]"
        role="listbox"
        aria-multiselectable="true"
      >
        {filtered.length === 0 ? (
          <div className="col-span-full text-center text-text-muted font-mono text-[11px] py-6">
            no matches for <span className="text-accent-purple">"{query}"</span>
          </div>
        ) : (
          filtered.map(s => (
            <StackChip
              key={s.techStackUuid}
              stack={s}
              selected={selectedIds.has(s.techStackUuid)}
              onClick={() => onToggle(s.techStackUuid)}
            />
          ))
        )}
      </div>
    </>
  );
}
