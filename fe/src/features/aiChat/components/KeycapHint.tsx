interface Props {
  keys: string[];
  label: string;
}

export function KeycapHint({ keys, label }: Props) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-term-ink-dimmer tracking-[.12em]">
      {keys.map((k) => (
        <kbd
          key={k}
          className="
            px-1 py-px border border-term-line-strong
            text-term-ink-dim text-[10px] leading-none
          "
        >
          {k}
        </kbd>
      ))}
      <span>{label}</span>
    </span>
  );
}
