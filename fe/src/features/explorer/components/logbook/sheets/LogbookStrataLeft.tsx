import React, { useMemo } from 'react';
import type { RepoData } from '../../../../../types/github';
import { parseRepoLanguages } from '../../../../../utils/logbookParser';

export const LogbookStrataLeft = React.memo(({ repo }: { repo: RepoData }) => {
  const langData = repo.parseData?.languages || {};
  const langTotal = Object.values(langData).reduce((a, b) => a + b, 0);

  const languages = useMemo(() => {
    return parseRepoLanguages(repo.parseData?.languages, repo.language);
  }, [repo.parseData?.languages, repo.language]);

  return (
    <div className="page-paper is-left">
      <div className="stL">
        <div className="pg-head">
          <div>§ 02A — <b>STRATA</b> / SOURCE BYTES</div>
          <div className="pn">PAGE 004</div>
        </div>
        <h1 className="headline">
          개발 언어<br />
          <span className="hl">비율 분석</span>.
          <span className="sub">
            LANG.BYTES · TOTAL {langTotal.toLocaleString()} B · 05 STRATA
          </span>
        </h1>
        <div className="strata" id="strata">
          {languages.map((l, i) => {
            const pct = langTotal > 0 ? (l.bytes / langTotal) * 100 : 100;
            const barWidth = Math.max(2.5, pct);
            return (
              <div key={l.name} className={`stratum ${i === 0 ? 'major' : ''}`} style={{ height: i === 0 ? 110 : 64 }}>
                <div className="bar-cell">
                  <div className="pct-bar" style={{ width: `${barWidth}%` }}></div>
                </div>
                <div className="meta">
                  <div className="lang">{l.name}</div>
                  <div className="bytes">{l.bytes.toLocaleString()} B</div>
                  <div className="pct">{pct.toFixed(2)}%</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="pg-foot">
          <div>Σ {langTotal.toLocaleString()} B</div>
          <div className="pn">— 004 —</div>
        </div>
      </div>
    </div>
  );
});
