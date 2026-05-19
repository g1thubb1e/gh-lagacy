interface Props {
  path: string;
  node?: string;
  onZoom?: () => void;
}

export function CodePathChip({ path, onZoom }: Props) {
  return (
    <button
      type="button"
      onClick={onZoom}
      aria-label={`코드 경로 ${path}로 이동`}
      className="
        inline-flex items-center gap-1.5
        px-1.5 py-px
        font-mono text-xs
        border border-term-code/40 bg-term-code/10
        cursor-pointer transition-colors duration-100
        hover:border-term-code hover:bg-term-code/20
        align-baseline
      "
    >
      <span className="text-term-code font-semibold">&lt;&gt;</span>
      <span className="text-term-code-text">{path}</span>
      <span className="text-term-ink-dimmer">↗</span>
    </button>
  );
}
