import { useState, useEffect } from 'react';

function useClock() {
  const [t, setT] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = (x: number) => String(x).padStart(2, '0');
  return `${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
}

export default function ComputerFooter() {
  const clock = useClock();
  return (
    <div
      className="flex items-center justify-between px-4 py-1.5 font-mono-code text-[10px] text-space-muted"
      style={{
        background: '#080c1e',
        borderTop: '1px solid rgba(0,212,255,0.18)',
      }}
    >
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-neon crt-blink" />
        <span className="font-pixel-lg text-[11px] text-cyan-neon/80">githubble</span>
        <span className="text-space-muted">v0.0.1</span>
      </div>
      <span className="font-mono-code text-cyan-neon/80 crt-glow-text-soft">{clock}</span>
    </div>
  );
}
