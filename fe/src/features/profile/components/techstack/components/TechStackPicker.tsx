import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import type { Stack } from '../types/techStackTypes';
import { StackChip } from './StackChip';

interface TechStackPickerProps {
  stacks: Stack[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
}

const CATEGORY_MAP: Record<string, string> = {
  all: '전체',
  language: '언어',
  framework: '프레임워크',
  tool: '도구',
  database: 'DB'
};

const CATEGORIES = ["all", "language", "framework", "tool", "database"] as const;

export function TechStackPicker({ stacks, selectedIds, onToggle }: TechStackPickerProps) {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: stacks.length };
    for (const s of stacks) {
      counts[s.category] = (counts[s.category] || 0) + 1;
    }
    return counts;
  }, [stacks]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stacks.filter(s => {
      if (activeCat !== "all" && s.category !== activeCat) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
  }, [stacks, query, activeCat]);

  return (
    <>
      {/* Search */}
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-[6px] mb-[10px]" role="tablist">
        {CATEGORIES.map(cat => {
          const isActive = activeCat === cat;
          return (
            <button
              key={cat}
              role="tab"
              aria-selected={isActive}
              className={`font-mono text-[11px] px-[10px] py-[4px] rounded border bg-transparent cursor-pointer transition-all duration-150 ${
                isActive 
                  ? 'text-accent-green border-accent-green-deep bg-[rgba(93,202,165,0.10)]' 
                  : 'border-border-purple-soft text-text-secondary hover:text-text-soft hover:border-border-purple'
              }`}
              onClick={() => setActiveCat(cat)}
            >
              {CATEGORY_MAP[cat]}
              <span className="ml-[6px] opacity-60 text-[10px]">{categoryCounts[cat] || 0}</span>
            </button>
          )
        })}
      </div>

      {/* Chip grid */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-[6px] max-h-[170px] overflow-y-auto py-2 pr-1 border-y border-border-purple-soft [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[rgba(127,119,221,0.25)] [&::-webkit-scrollbar-thumb]:rounded-[4px] hover:[&::-webkit-scrollbar-thumb]:bg-[rgba(127,119,221,0.4)]" role="listbox" aria-multiselectable="true">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center text-text-muted font-mono text-[11px] py-6">
            no matches for <span className="text-accent-purple">"{query}"</span>
          </div>
        ) : (
          filtered.map(s => (
            <StackChip
              key={s.id}
              stack={s}
              selected={selectedIds.has(s.id)}
              onClick={() => onToggle(s.id)}
            />
          ))
        )}
      </div>
    </>
  );
}
