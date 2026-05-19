import React, { useMemo } from 'react';
import { useLogbookSummary } from '../../../hooks/useLogbookData';
import { parseLogbookSummary } from '../../../../../utils/logbookParser';
import type { RepoData } from '../../../../../types/github';

export const LogbookOverviewLeft = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: summary } = useLogbookSummary(repo?.parseData?.owner, repo?.name);

  const paragraphs = useMemo(() => parseLogbookSummary(summary?.explanation), [summary]);

  const overview = paragraphs.map((p, i) => ({
    n: `§${String(i + 1).padStart(2, '0')}`,
    body: p,
    featured: i === 0
  }));

  const sliced = overview.slice(0, 4);

  return (
    <div className="page-paper is-left">
      <div className="ovL">
        <div className="pg-head">
          <div>§ 01 — <b>OVERVIEW</b> / SYSTEM AT A GLANCE</div>
          <div className="pn">PAGE 002</div>
        </div>
        <h1 className="headline">
          <span className="italic">실시간</span>으로<br />
          레포지토리의<br />
          <span className="hl">개요</span>를 분석합니다.
          <span className="sub">
            09 FIELD NOTES · <span className="accent">{repo?.parseData?.owner}/{repo?.name}</span> · TRANSPORT — SSE
          </span>
        </h1>
        <div className="notes reveal">
          {sliced.map((o, i) => (
            <div key={i} className={`note ${o.featured ? 'featured' : ''}`}>
              <div className="num">{o.n}</div>
              <div className="body" dangerouslySetInnerHTML={{ __html: o.body }} />
            </div>
          ))}
        </div>
        <div className="pg-foot">
          <div>LOGBOOK 005 · §01</div>
          <div className="pn">— 002 —</div>
        </div>
      </div>
    </div>
  );
});
