import React, { useMemo } from 'react';
import { useLogbookSummary } from '../../../hooks/useLogbookData';
import { parseLogbookSummary } from '../../../../../utils/logbookParser';
import type { RepoData } from '../../../../../types/github';

export const LogbookOverviewRight = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: summary } = useLogbookSummary(repo?.parseData?.owner, repo?.name);

  const paragraphs = useMemo(() => parseLogbookSummary(summary?.explanation), [summary]);

  const overview = paragraphs.map((p, i) => ({
    n: `§${String(i + 1).padStart(2, '0')}`,
    body: p,
    featured: i === 0
  }));

  const sliced = overview.slice(4);

  return (
    <div className="page-paper is-right">
      <div className="ovR">
        <div className="pg-head">
          <div>§ 01 — <b>OVERVIEW</b> · CONTINUED</div>
          <div className="pn">PAGE 003</div>
        </div>
        <div className="notes reveal">
          {sliced.map((o, i) => (
            <div key={i} className={`note ${o.featured ? 'featured' : ''}`}>
              <div className="num">{o.n}</div>
              <div className="body" dangerouslySetInnerHTML={{ __html: o.body }} />
            </div>
          ))}
        </div>
        <div className="pg-foot">
          <div>09 NOTES · KEEP-ALL JUSTIFY</div>
          <div className="pn">— 003 —</div>
        </div>
      </div>
    </div>
  );
});
