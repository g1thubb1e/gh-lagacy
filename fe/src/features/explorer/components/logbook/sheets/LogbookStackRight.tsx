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
          <span className="italic">핵심</span>&nbsp;개발<br />
          <span className="hl">기술 스택</span>.
          <span className="sub flex items-center gap-2">
            STACK · {stack.length} INSTRUMENTS
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              title="Refresh Tech Stack"
              className="bg-transparent border-none text-(--ink-soft) p-0.5 inline-flex items-center justify-center transition-all duration-200 cursor-pointer disabled:cursor-not-allowed hover:enabled:text-[var(--accent)] opacity-80 disabled:opacity-50"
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
            <div className="flex flex-col items-center gap-3 py-12 text-(--ink-soft)">
              <div className="font-medium text-[11px] font-mono tracking-[0.12em] uppercase">
                {isFetching ? 'ANALYZING TECH STACK...' : 'TECH STACK ANALYSIS INCOMPLETE'}
              </div>
              <p className="font-normal text-[11.5px] leading-relaxed text-(--ink-fade) m-0 text-center max-w-[280px] font-sans">
                {isFetching
                  ? '백엔드에서 레포지토리의 테크스택을 분석하고 있습니다. 잠시만 기다려주세요.'
                  : '테크스택 분석이 지연되었거나 SSE 이벤트가 아직 수신되지 않았습니다.'}
              </p>
              <button
                onClick={() => refetch()}
                disabled={isFetching}
                className="mt-2 px-3.5 py-1.5 font-semibold text-[10px] font-mono tracking-[0.08em] uppercase border border-[var(--ink-soft)] rounded bg-transparent text-(--ink-soft) cursor-pointer disabled:cursor-not-allowed opacity-100 disabled:opacity-50 transition-all duration-200 hover:enabled:bg-(--ink-soft) hover:enabled:text-[#14110d]"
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
