import React, { useMemo } from 'react';
import { useLogbookSummary } from '../../../hooks/useLogbookData';
import type { RepoData } from '../../../../../types/github';

export const SummaryPage = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: summary } = useLogbookSummary(repo?.parseData?.owner, repo?.name);

  const paragraphs = useMemo(() => summary?.explanation
    ? summary.explanation.split(/\d+\)\s+/).map(s => s.trim()).filter(Boolean)
    : [], [summary]);

  const lead = paragraphs[0] || 'Fetching AI summary...';
  const body = paragraphs.slice(1);
  const totalLength = summary?.explanation?.length || 0;
  const isLong = totalLength > 400;
  const isVeryLong = totalLength > 800;

  return (
    <div className="page-paper is-left">
      <div className="page-inner is-left">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">01</span>
            <span>SUMMARY</span>
          </div>
          <div className="page-section-title">
            <strong>AI-COMPILED</strong>
            ARCHIVED · v0.2.0
          </div>
        </header>

        <div className={`summary-body ${isVeryLong ? 'is-very-long' : isLong ? 'is-long' : ''}`}>
          <p className="summary-lead">
            <span className="accent">{repo.name}</span> {lead}
          </p>
          {body.map((p, i) => (
            <p key={i} className="summary-para">
              <span className="marker">{String(i + 2).padStart(2, '0')}</span>
              <span>{p}</span>
            </p>
          ))}
          <p className="summary-byline">
            Compiled by AI · 2026.05.14 03:42 UTC
          </p>
        </div>

        <footer className="page-footer">
          <span>Section / Summary</span>
          <span className="page-num-stamp">— 02 —</span>
        </footer>
      </div>
    </div>
  );
});
