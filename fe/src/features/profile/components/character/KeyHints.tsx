const KEY_CAP_BASE = 'inline-flex items-center justify-center w-3.5 h-3.5 font-pixel-lg font-bold text-[8px]';
const KEY_CAP_GOLD = `${KEY_CAP_BASE} bg-[#1a2744] border border-yellow-400/50 text-white`;
const KEY_CAP_MAGENTA = `${KEY_CAP_BASE} bg-[#4a1a3a] border border-pink-500/50 text-pink-300`;
const KEY_CAP_CYAN = `${KEY_CAP_BASE} bg-[#0f2b3d] border border-cyan-400/60 text-cyan-neon`;
const KEY_LABEL = 'font-pixel-lg text-[9px] text-white/60';
const KEY_DOT = 'font-pixel-lg text-[9px] text-yellow-400/30';

export default function KeyHints() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 bg-[#0a0e1f] px-2 py-[5px]">
      <div className="flex gap-px">
        {(['W', 'A', 'S', 'D'] as const).map((k) => (
          <span key={k} className={KEY_CAP_GOLD}>
            {k}
          </span>
        ))}
      </div>
      <span className={KEY_LABEL}>이동</span>
      <span className={KEY_DOT}>·</span>
      <span className={KEY_CAP_MAGENTA}>E</span>
      <span className={KEY_LABEL}>상호작용</span>
      <span className={KEY_DOT}>·</span>
      <span className={KEY_CAP_CYAN}>V</span>
      <span className={KEY_LABEL}>시점</span>
    </div>
  );
}
