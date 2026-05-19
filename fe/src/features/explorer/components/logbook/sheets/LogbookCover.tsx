import React from 'react';
import type { RepoData } from '../../../../../types/github';

export const Cover = React.memo(({ repo }: { repo: RepoData }) => {
  const owner = repo?.parseData?.owner || repo?.full_name?.split('/')[0] || '';
  return (
    <div className="cover-face">
      <div className="cover-vertical">
        REPOSITORY · LOGBOOK · VOL. 026 · ARCHIVED
      </div>
      <div className="cover-inner">
        <div className="cover-top">
          <div className="cover-tag"><span className="square"></span> ARCHIVED ENTRY</div>
          <div className="cover-vol">No. 026 / 2026</div>
        </div>

        <div className="cover-title-block">
          <div className="cover-stamp">A REPOSITORY LOGBOOK</div>
          <div className="cover-repo-owner">@{owner}</div>
          <h1 
            className="cover-repo-name"
            style={{
              fontSize: (owner.length + (repo?.name?.length || 0)) > 30 
                ? 'clamp(24px, 5vw, 48px)'
                : (owner.length + (repo?.name?.length || 0)) > 20 
                  ? 'clamp(32px, 7vw, 72px)'
                  : 'clamp(48px, 10vw, 128px)'
            }}
          >
            <span>{owner}</span>
            <span className="slash">/</span>
            {repo?.name}
          </h1>
          <div className="cover-rule">
            <span>github.com/{repo.full_name}</span>
            <span className="line"></span>
            <span>main</span>
          </div>

          <div className="cover-bottom">
            <div className="cover-stat">
              <div className="k">Commits</div>
              <div className="v">{repo.commits_count}</div>
            </div>
            <div className="cover-stat">
              <div className="k">Stars</div>
              <div className="v">{repo.stargazers_count}</div>
            </div>
            <div className="cover-stat">
              <div className="k">Contributors</div>
              <div className="v">{repo.contributors_count}</div>
            </div>
            <div className="cover-stat">
              <div className="k">Forks</div>
              <div className="v">{repo.forks_count}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="cover-mark">EST<br />2026</div>
    </div>
  );
});

export const BackCover = React.memo(({ repo }: { repo: RepoData }) => {
  return (
    <div className="backcover-face">
      <div className="cover-tag" style={{ position: "relative", zIndex: 2 }}>
        <span className="square"></span> END OF ENTRY
      </div>
      <div className="backcover-inner">
        <div className="backcover-sub">Logbook · Vol. 026</div>
        <div className="backcover-title">FIN.</div>
        <div className="backcover-sub">— compiled ARCHIVED —</div>
      </div>
      <div className="cover-tag" style={{ position: "relative", zIndex: 2, justifyContent: "flex-end" }}>
        <span>{repo?.parseData?.owner}/{repo?.name}</span>
      </div>
    </div>
  );
});
