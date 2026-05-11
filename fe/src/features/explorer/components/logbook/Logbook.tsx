import { useState, useEffect } from 'react';
import { useKey } from '../../../../hooks/useKeyboard';
import type { LogbookSpread } from './LogbookTypes';
import '../../styles/logbook.css';

interface LogbookProps {
  open: boolean;
  onClose: () => void;
  spreads: LogbookSpread[];
}

export function Logbook({ open, onClose, spreads }: LogbookProps) {
  const [idx, setIdx] = useState(0);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (open) {
      setIdx(0);
      const t = setTimeout(() => setOpened(true), 220);
      return () => clearTimeout(t);
    } else {
      setOpened(false);
    }
  }, [open]);

  useKey('Escape', onClose, open);
  useKey('ArrowRight', () => {
    if (open) setIdx(i => Math.min(i + 1, spreads.length - 1));
  }, open);
  useKey('ArrowLeft', () => {
    if (open) setIdx(i => Math.max(i - 1, 0));
  }, open);

  // Fallback L hotkey from the original code (or just let ExplorerPage handle it)
  // Let ExplorerPage handle it so that it's consistent.

  if (!open) return null;

  const currentSpread = spreads[idx];

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center"
      style={{
        background: 'radial-gradient(ellipse at center, rgba(8,9,14,.7) 0%, rgba(8,9,14,.92) 100%)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={onClose}
    >
      {/* dust motes */}
      <div className="absolute inset-0 pointer-events-none opacity-40" style={{
        background: 'radial-gradient(circle at 30% 40%, oklch(0.78 0.14 220 / .12), transparent 40%), radial-gradient(circle at 70% 60%, oklch(0.75 0.10 280 / .10), transparent 45%)'
      }} />

      <div className="logbook-scene" onClick={e => e.stopPropagation()}>
        <div className="logbook-book">
          {/* === COVER === */}
          <div className="absolute inset-0 z-7 transition-transform duration-1100"
            style={{
              transformOrigin: 'left center',
              transform: opened ? 'rotateY(-168deg)' : 'rotateY(0deg)',
              transformStyle: 'preserve-3d',
            }}
          >
            <div className="logbook-cover">
              <svg className="absolute left-1/2 top-6 bottom-6 w-2 -translate-x-1/2" viewBox="0 0 4 100" preserveAspectRatio="none">
                <line x1="2" y1="0" x2="2" y2="100" className="logbook-stitch" />
              </svg>
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center px-12">
                  <div className="font-mono text-[10px] tracking-[0.4em]" style={{ color: 'oklch(0.78 0.10 80 / .8)' }}>VOYAGE LOG · MMXXVI</div>
                  <div className="mt-5 font-serif text-[44px] leading-[1.05] tracking-tight" style={{ color: 'oklch(0.86 0.06 80)' }}>
                    Github 기록부
                  </div>
                  <div className="mt-2 font-sans text-[12px] tracking-[0.32em]" style={{ color: 'oklch(0.78 0.10 80 / .7)' }}>
                    THE OBSERVER&apos;S LOGBOOK
                  </div>
                  <div className="mt-10 mx-auto w-[120px] h-px" style={{ background: 'oklch(0.78 0.10 80 / .5)' }} />
                  <div className="mt-6 font-mono text-[10px] tracking-[0.28em]" style={{ color: 'oklch(0.78 0.10 80 / .55)' }}>
                    KEPT BY · CAPTAIN OF GITHUBBLE
                  </div>
                </div>
              </div>
              {/* corner ornaments */}
              {[[20, 20], [20, 'auto'], ['auto', 20], ['auto', 'auto']].map((c, i) => (
                <span key={i} className="absolute w-6 h-6"
                  style={{
                    top: c[0] === 'auto' ? 'auto' : c[0], bottom: c[0] === 'auto' ? 20 : 'auto',
                    left: c[1] === 'auto' ? 'auto' : c[1], right: c[1] === 'auto' ? 20 : 'auto',
                    borderColor: 'oklch(0.78 0.10 80 / .4)',
                    borderStyle: 'solid',
                    borderWidth: `${i < 2 ? '1px' : '0'} ${i % 2 === 0 ? '0' : '1px'} ${i >= 2 ? '1px' : '0'} ${i % 2 === 0 ? '1px' : '0'}`,
                  }} />
              ))}
            </div>
            {/* back of cover */}
            <div className="absolute inset-0" style={{
              transform: 'rotateY(180deg)',
              background: 'linear-gradient(135deg, oklch(0.22 0.03 240), oklch(0.14 0.03 235))',
              boxShadow: 'inset 12px 0 24px -12px rgba(0,0,0,.6)',
              backfaceVisibility: 'hidden',
            }} />
          </div>

          {/* === SPREADS === */}
          <div className="absolute inset-0">
            <div className="absolute top-0 left-0 w-1/2 h-full">
              <div className="logbook-face front" style={{ position: 'absolute', inset: 0 }}>
                <SpreadInner side="left">{currentSpread?.L}</SpreadInner>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-1/2 h-full">
              <div className="logbook-face front" style={{ position: 'absolute', inset: 0 }}>
                <SpreadInner side="right">{currentSpread?.R}</SpreadInner>
              </div>
            </div>
          </div>

          <div className="logbook-ribbon" />
          <div className="logbook-bookmark" />

          {/* Navigation overlay */}
          <div className="absolute -bottom-14 left-0 right-0 flex items-center justify-between text-(--logbook-text-dim) font-mono text-[10px] tracking-[0.22em]">
            <button onClick={() => setIdx(i => Math.max(0, i - 1))}
              disabled={idx === 0}
              className="flex items-center gap-2 h-9 px-3 rounded-lg bg-(--logbook-surface) backdrop-blur-md border border-white/5 disabled:opacity-30 hover:text-(--logbook-accent) transition hover:cursor-pointer">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
              PREV SPREAD
            </button>

            <div className="flex items-center gap-2.5 hover:cursor-pointer">
              {spreads.map((_, i) => (
                <button key={i} onClick={() => setIdx(i)} className="flex flex-col items-center group">
                  <span className={`block w-8 h-[3px] rounded-full transition ${i === idx ? 'bg-(--logbook-accent)' : 'bg-white/15 group-hover:bg-white/30'}`}
                    style={i === idx ? { boxShadow: '0 0 10px var(--logbook-accent-glow)' } : {}} />
                  <span className={`mt-1 text-[9px] tracking-[0.2em] ${i === idx ? 'text-(--logbook-accent)' : 'text-white/30'}`}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </button>
              ))}
            </div>

            <button onClick={() => setIdx(i => Math.min(spreads.length - 1, i + 1))}
              disabled={idx === spreads.length - 1}
              className="flex items-center gap-2 h-9 px-3 rounded-lg bg-(--logbook-surface) backdrop-blur-md border border-white/5 disabled:opacity-30 hover:text-(--logbook-accent) transition hover:cursor-pointer">
              NEXT SPREAD
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </div>

          <button onClick={onClose}
            className="absolute -top-12 right-0 flex items-center gap-2 h-9 px-3 rounded-lg bg-(--logbook-surface) backdrop-blur-md border border-white/5 font-mono text-[10px] tracking-[0.22em] text-(--logbook-text-dim) hover:text-(--logbook-accent) hover:cursor-pointer transition">
            CLOSE LOGBOOK
            <span className="opacity-60">ESC</span>
          </button>

          <div className="absolute -top-12 left-0 font-mono text-[10px] tracking-[0.22em] text-white/50 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-(--logbook-accent)" style={{ boxShadow: '0 0 8px var(--logbook-accent-glow)' }} />
            VOYAGE LOG · SPREAD {String(idx + 1).padStart(2, '0')} / {String(spreads.length).padStart(2, '0')}
            <span className="text-white/30">·</span>
            <span className="text-(--logbook-text-dim) uppercase">{currentSpread?.name}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SpreadInner({ side, children }: { side: 'left' | 'right', children: React.ReactNode }) {
  return (
    <div className={`absolute inset-0 ${side === 'left' ? 'pl-12 pr-8' : 'pl-8 pr-12'} py-10`}>
      <div className="foxing" />
      <div className="relative h-full">{children}</div>
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between font-mono text-[9px] tracking-[0.32em]" style={{ color: 'rgba(60,40,15,.5)' }}>
        <span>{side === 'left' ? 'VERSO' : 'RECTO'}</span>
        <span>—— GITHUBBLE · MMXXVI ——</span>
        <span>{side === 'left' ? '§' : '¶'}</span>
      </div>
    </div>
  );
}
