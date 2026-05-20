import React, { useMemo } from 'react';
import { useLogbookSummary } from '../../../hooks/useLogbookData';
import { parseLogbookSummary } from '../../../../../utils/logbookParser';
import type { RepoData } from '../../../../../types/github';

export const LogbookOverviewLeft = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: summary, isLoading, isError, refetch } = useLogbookSummary(repo?.parseData?.owner, repo?.name);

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
          <span className="hl">요약</span>을 제공합니다.
          <span className="sub">
            09 FIELD NOTES · <span className="accent">{repo?.parseData?.owner}/{repo?.name}</span> · TRANSPORT — SSE
          </span>
        </h1>
        {isError ? (
          <div className="notes reveal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '260px', textAlign: 'center', gap: '12px' }}>
            <div className="font-medium text-[11px] font-mono tracking-[0.12em] uppercase" style={{ color: '#ef4444' }}>
              SUMMARY FAILED
            </div>
            <p className="font-normal text-[11.5px] leading-relaxed m-0" style={{ color: 'var(--ink-fade)', maxWidth: '280px', fontFamily: 'Pretendard, sans-serif' }}>
              요약 데이터를 불러오지 못했습니다.
            </p>
            <button 
              onClick={() => refetch()}
              style={{
                marginTop: '8px',
                padding: '6px 14px',
                font: '600 10px "JetBrains Mono", monospace',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                border: '1px solid var(--ink-soft)',
                borderRadius: '4px',
                background: 'transparent',
                color: 'var(--ink-soft)',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseOver={(e) => { e.currentTarget.style.background = 'var(--ink-soft)'; e.currentTarget.style.color = '#14110d'; }}
              onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--ink-soft)'; }}
            >
              다시 시도
            </button>
          </div>
        ) : isLoading || !summary?.explanation ? (
          <div className="notes reveal" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '260px', textAlign: 'center', gap: '12px' }}>
            <div className="font-medium text-[11px] font-mono tracking-[0.12em] uppercase" style={{ color: 'var(--ink-soft)' }}>
              {isLoading ? 'ANALYZING REPOSITORY...' : 'SUMMARY NOT YET READY'}
            </div>
            <p className="font-normal text-[11.5px] leading-relaxed m-0" style={{ color: 'var(--ink-fade)', maxWidth: '280px', fontFamily: 'Pretendard, sans-serif' }}>
              {isLoading
                ? '백엔드에서 AI 요약 분석을 수행하고 있습니다. 잠시만 기다려주세요.'
                : 'AI 요약 분석이 아직 완료되지 않았습니다. 분석 완료 시 알림이 전송됩니다.'}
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
          <div>LOGBOOK 005 · §01</div>
          <div className="pn">— 002 —</div>
        </div>
      </div>
    </div>
  );
});
