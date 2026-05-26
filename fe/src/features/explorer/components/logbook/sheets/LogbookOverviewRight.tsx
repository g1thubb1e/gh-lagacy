import React, { useMemo } from 'react';
import { useLogbookSummary } from '../../../hooks/useLogbookData';
import { parseLogbookSummary } from '../../../../../utils/logbookParser';
import type { RepoData } from '../../../../../types/github';

export const LogbookOverviewRight = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: summary, isLoading, isError } = useLogbookSummary(repo?.parseData?.owner, repo?.name);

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
        {isError ? (
          <div className="notes reveal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '260px', textAlign: 'center', gap: '12px' }}>
            <div className="font-medium text-[11px] font-mono tracking-[0.12em] uppercase" style={{ color: '#ef4444' }}>
              SUMMARY FAILED
            </div>
            <p className="font-normal text-[11.5px] leading-relaxed m-0" style={{ color: 'var(--ink-fade)', maxWidth: '280px', fontFamily: 'Pretendard, sans-serif' }}>
              요약 데이터를 불러오지 못했습니다.
            </p>
          </div>
        ) : isLoading || !summary?.explanation ? (
          <div className="notes reveal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '260px', textAlign: 'center', gap: '12px' }}>
            <div className="font-medium text-[11px] font-mono tracking-[0.12em] uppercase" style={{ color: 'var(--ink-soft)' }}>
              WAITING FOR SUMMARY
            </div>
            <p className="font-normal text-[11.5px] leading-relaxed m-0" style={{ color: 'var(--ink-fade)', maxWidth: '280px', fontFamily: 'Pretendard, sans-serif' }}>
              왼쪽 페이지에서 분석 진행 상태를 확인하실 수 있습니다.
            </p>
          </div>
        ) : (
          <div className="notes reveal">
            {sliced.map((o, i) => (
              <div key={i} className={`note ${o.featured ? 'featured' : ''}`}>
                <div className="num">{o.n}</div>
                <div className="body" dangerouslySetInnerHTML={{ __html: o.body }} />
              </div>
            ))}
          </div>
        )}
        <div className="pg-foot">
          <div>09 NOTES · KEEP-ALL JUSTIFY</div>
          <div className="pn">— 003 —</div>
        </div>
      </div>
    </div>
  );
});
