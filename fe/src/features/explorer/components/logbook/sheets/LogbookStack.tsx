import React, { useMemo } from 'react';
import type { RepoData } from '../../../../../types/github';

const LANG_COLORS: Record<string, string> = {
  JavaScript: '#FFD700',
  TypeScript: '#0099FF',
  Python: '#45D4FF',
  Java: '#FFA500',
  Go: '#00E5FF',
  Rust: '#FF5722',
  C: '#D1D1D1',
  'C++': '#FF4081',
  HTML: '#FF4E11',
  CSS: '#B15BFF',
  Shell: '#89e051',
  default: 'var(--accent)'
};

export const StackPage = React.memo(({ repo }: { repo: RepoData }) => {
  const langData = repo.parseData?.languages || {};
  const total = Object.values(langData).reduce((a, b) => a + b, 0);

  const langs = useMemo(() => {
    if (total === 0) {
      return [{ name: repo.language || 'Unknown', percent: 100, color: 'var(--accent)' }];
    }
    return Object.entries(langData)
      .map(([name, val]) => ({
        name,
        percent: (val / total) * 100,
        color: LANG_COLORS[name] || LANG_COLORS.default
      }))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 12);
  }, [langData, total, repo.language]);

  return (
    <div className="page-paper is-right">
      <div className="page-inner is-right">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">02</span>
            <span>COMPOSITION</span>
          </div>
          <div className="page-section-title">
            <strong>STACK · LANGUAGES</strong>
            {langs.length} LANGS / COMPOSITION
          </div>
        </header>

        <div className="stack-section-label">
          <span>LANGUAGE COMPOSITION</span>
          <span className="count">{langs.length}</span>
        </div>

        <div className="lang-bar">
          {langs.map(l => (
            <div
              key={l.name}
              className="seg"
              style={{ width: `${l.percent}%`, background: l.color }}
              title={`${l.name} ${l.percent.toFixed(1)}%`}
            />
          ))}
        </div>

        <div className="lang-list">
          {langs.map(l => (
            <div key={l.name} className="lang-row">
              <span className="swatch" style={{ background: l.color }}></span>
              <span className="name">{l.name}</span>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${l.percent}%`, background: l.color }} />
              </div>
              <span className="pct">{l.percent.toFixed(1)}%</span>
            </div>
          ))}
        </div>

        <div className="stack-section-label" style={{ marginTop: '24px' }}>
          <span>PRIMARY INFRASTRUCTURE</span>
        </div>
        <div className="infra-grid">
          <div className="infra-item">
            <div className="k">RUNTIME</div>
            <div className="v">{repo.language || 'Multiple'}</div>
          </div>
          <div className="infra-item">
            <div className="k">ENVIRONMENT</div>
            <div className="v">Production</div>
          </div>
          <div className="infra-item">
            <div className="k">STARS</div>
            <div className="v">{(repo.stargazers_count / 1000).toFixed(1)}k</div>
          </div>
        </div>

        <footer className="page-footer">
          <span className="page-num-stamp">— 03 —</span>
          <span>Section / Stack</span>
        </footer>
      </div>
    </div>
  );
});
