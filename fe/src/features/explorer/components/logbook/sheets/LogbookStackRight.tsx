import React from 'react';
import type { RepoData } from '../../../../../types/github';
import { useLogbookTechStack } from '../../../hooks/useLogbookData';

export const LogbookStackRight = React.memo(({ repo }: { repo: RepoData }) => {
  const { data: stack = [], refetch, isFetching } = useLogbookTechStack(repo?.parseData?.owner, repo?.name);

  return (
    <div className="page-paper is-right">
      <style>{`
        @keyframes spin-refresh {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .spin-refresh-icon {
          animation: spin-refresh 1s linear infinite;
        }
      `}</style>
      <div className="stR">
        <div className="pg-head">
          <div>§ 02B — <b>INSTRUMENTS</b> / TECH STACK</div>
          <div className="pn">PAGE 005</div>
        </div>
        <h1 className="headline">
          <span className="italic">핵심</span>&nbsp;개발<br/>
          <span className="hl">기술 스택</span>.
          <span className="sub" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            STACK · {stack.length} INSTRUMENTS
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              title="Refresh Tech Stack"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--ink-soft)',
                cursor: isFetching ? 'not-allowed' : 'pointer',
                padding: '2px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: isFetching ? 0.5 : 0.8,
                transition: 'all 0.2s ease',
              }}
              onMouseOver={(e) => { if (!isFetching) e.currentTarget.style.color = 'var(--accent)'; }}
              onMouseOut={(e) => { if (!isFetching) e.currentTarget.style.color = 'var(--ink-soft)'; }}
            >
              <svg 
                className={isFetching ? "spin-refresh-icon" : ""}
                width="13" 
                height="13" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
              </svg>
            </button>
          </span>
        </h1>
        <div className="stack-list">
          {stack.map((s, i) => (
            <div key={s.techStackUuid} className={`instrument ${i === 0 ? 'featured' : ''}`}>
              <div className="idx">{String(i + 1).padStart(2, '0')}</div>
              <div className="name">
                {s.name}
              </div>
              <div className="swatch-row">
                <span className="swatch" style={{ background: s.color || 'var(--accent)' }}></span>
                <span className="hex">{s.color || 'N/A'}</span>
              </div>
            </div>
          ))}
          {stack.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '48px 0', color: 'var(--ink-soft)' }}>
              <div style={{ font: '500 11px "JetBrains Mono", monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                {isFetching ? 'ANALYZING TECH STACK...' : 'TECH STACK ANALYSIS INCOMPLETE'}
              </div>
              <p style={{ font: '400 11.5px/1.4 "Space Grotesk", sans-serif', color: 'var(--ink-fade)', margin: 0, textAlign: 'center', maxWidth: '280px' }}>
                {isFetching 
                  ? '백엔드에서 레포지토리의 테크스택을 분석하고 있습니다. 잠시만 기다려주세요.' 
                  : '테크스택 분석이 지연되었거나 SSE 이벤트가 아직 수신되지 않았습니다.'}
              </p>
              <button
                onClick={() => refetch()}
                disabled={isFetching}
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
                  cursor: isFetching ? 'not-allowed' : 'pointer',
                  opacity: isFetching ? 0.5 : 1,
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => { if (!isFetching) { e.currentTarget.style.background = 'var(--ink-soft)'; e.currentTarget.style.color = '#14110d'; } }}
                onMouseOut={(e) => { if (!isFetching) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--ink-soft)'; } }}
              >
                {isFetching ? 'LOADING...' : 'TRY REFRESH'}
              </button>
            </div>
          )}
        </div>
        <div className="pg-foot">
          <div>05 INSTRUMENTS</div>
          <div className="pn">— 005 —</div>
        </div>
      </div>
    </div>
  );
});
