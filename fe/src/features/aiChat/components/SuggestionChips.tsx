interface Props {
  items: string[];
  onPick: (item: string) => void;
}

export function SuggestionChips({ items, onPick }: Props) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className="
            px-2.5 py-1.5 font-mono text-[12.5px] tracking-[.02em] whitespace-nowrap
            text-term-ink-dim bg-transparent
            cursor-pointer transition-colors duration-150
            hover:text-term-ink hover:bg-white/[.03]
          "
        >
          <span className="text-term-ink-dimmer mr-1">+</span>
          {s}
        </button>
      ))}
    </div>
  );
}
