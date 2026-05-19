import React, { useMemo, useState, useEffect } from 'react';
import type { RepoData } from '../../../../../types/github';
import { parseRepoLanguages } from '../../../../../utils/logbookParser';

const LANGUAGE_COLORS: Record<string, string> = {
  CSS: 'oklch(0.16 0.012 90)',        // Original HTML CSS Ink-like dark
  Java: 'oklch(0.88 0.22 125)',       // Original HTML Java Accent light-green/yellow
  HTML: 'oklch(0.55 0.16 45)',        // Original HTML HTML brownish/orange
  SCSS: 'oklch(0.62 0.10 280)',       // Original HTML SCSS purple
  Sass: 'oklch(0.62 0.10 280)',       // Sass mapped to SCSS purple
  Dockerfile: 'oklch(0.70 0.012 90)', // Original HTML Dockerfile grey
  TypeScript: 'oklch(0.60 0.14 250)', // TypeScript Blue
  JavaScript: 'oklch(0.85 0.15 100)', // JavaScript Yellow
  Python: 'oklch(0.55 0.12 210)',     // Python Blue
  Go: 'oklch(0.65 0.11 200)',
  Rust: 'oklch(0.50 0.14 30)',
  C: 'oklch(0.40 0.02 240)',
  'C++': 'oklch(0.50 0.12 250)',
  'C#': 'oklch(0.45 0.15 280)',
  Ruby: 'oklch(0.45 0.15 10)',
  PHP: 'oklch(0.50 0.08 270)',
};

const COLORS = [
  'oklch(0.88 0.22 125)', // accent
  'oklch(0.55 0.16 45)',  // html brown
  'oklch(0.62 0.10 280)', // scss purple
  'oklch(0.16 0.012 90)', // css dark
  'oklch(0.70 0.012 90)', // dockerfile grey
];

function getLangFontSize(name: string, isMajor: boolean): string {
  const n = name.length;
  if (isMajor) {
    if (n <= 4) return '32px';
    if (n <= 6) return '26px';
    if (n <= 8) return '22px';
    return '18px';
  }
  if (n <= 4) return '22px';
  if (n <= 6) return '18px';
  if (n <= 8) return '15px';
  return '13px';
}

export const LogbookStrataLeft = React.memo(({ repo }: { repo: RepoData }) => {
  const langData = repo.parseData?.languages || {};
  const langTotal = Object.values(langData).reduce((a, b) => a + b, 0);

  const languages = useMemo(() => {
    return parseRepoLanguages(repo.parseData?.languages, repo.language);
  }, [repo.parseData?.languages, repo.language]);

  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    setAnimate(false);
    const timer = setTimeout(() => {
      setAnimate(true);
    }, 150);
    return () => clearTimeout(timer);
  }, [repo]);

  const numberWords = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  const countWord = numberWords[languages.length] || languages.length.toString();
  const strataCountStr = languages.length.toString().padStart(2, '0');

  return (
    <div className="page-paper is-left">
      <div className="stL">
        <div className="pg-head">
          <div>§ 02A — <b>STRATA</b> / SOURCE BYTES</div>
          <div className="pn">PAGE 004</div>
        </div>
        
        <h1 className="headline">
          <span className="italic">{countWord}</span>&nbsp;tongues,<br />
          <span className="hl">{countWord.toLowerCase()} layers</span>.
          <span className="sub">LANG.BYTES · TOTAL {langTotal.toLocaleString()} B · {strataCountStr} STRATA</span>
        </h1>

        <div className="strata-wrap">
          <div className="strata-axis">
            <span>0%</span><span>25</span><span>50</span><span>75</span><span>100%</span>
          </div>
          <div className="strata-totalbar" id="totalbar">
            {languages.map((l, i) => {
              const pct = langTotal > 0 ? (l.bytes / langTotal) * 100 : 0;
              const color = LANGUAGE_COLORS[l.name] || COLORS[i % COLORS.length];
              return (
                <div 
                  key={`seg-${l.name}`} 
                  className="seg" 
                  style={{ 
                    flex: `${pct} 0 0`, 
                    background: color,
                    display: pct > 0 ? 'block' : 'none' 
                  }} 
                  title={`${l.name} ${pct.toFixed(2)}%`}
                />
              );
            })}
          </div>

          <div className="strata" id="strata">
            {languages.map((l, i) => {
              const pct = langTotal > 0 ? (l.bytes / langTotal) * 100 : (i === 0 ? 100 : 0);
              const barWidth = Math.max(1.2, pct);
              const color = LANGUAGE_COLORS[l.name] || COLORS[i % COLORS.length];
              return (
                <div 
                  key={l.name} 
                  className={`stratum ${i === 0 ? 'major' : ''}`}
                  style={{ '--swatch': color } as React.CSSProperties}
                >
                  <div className="rank">L{(i + 1).toString().padStart(2, '0')}</div>
                  <div className="lang" style={{ fontSize: getLangFontSize(l.name, i === 0) }}>
                    <span className="lang-name">{l.name}</span>
                  </div>
                  <div className="bar-cell">
                    <div 
                      className="pct-bar" 
                      data-w={barWidth}
                      style={{ width: animate ? `${barWidth}%` : '0%' }}
                    ></div>
                  </div>
                  <div className="figures">
                    <div className="pct">{pct.toFixed(2)}<span className="unit">%</span></div>
                    <div className="bytes">{l.bytes.toLocaleString()} B</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pg-foot">
          <div>Σ {langTotal.toLocaleString()} B</div>
          <div className="pn">— 004 —</div>
        </div>
      </div>
    </div>
  );
});
