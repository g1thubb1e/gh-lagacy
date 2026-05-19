interface Props {
  repoName?: string;
}

export function AiPanelFooter({ repoName }: Props) {
  return (
    <footer className="h-6 flex items-center gap-3 px-3.5 border-t border-term-line-soft bg-black/[.2] font-mono text-[10px] text-term-ink-dimmer tracking-[.12em]">
      <span>↵ SEND</span>
      <span>·</span>
      <span>ESC CLOSE</span>
      {repoName && (
        <span className="ml-auto text-term-ink-dim">{repoName}</span>
      )}
    </footer>
  );
}
