import React, { useMemo, Fragment } from 'react';
import { ExternalLink } from 'lucide-react';
import { useLogbookContent } from '../../../hooks/useLogbookData';
import type { RepoData } from '../../../../../types/github';

function highlight(line: string, ext: string) {
  if (!line) return [{ t: line, c: "" }];
  const isTs = ext === "ts" || ext === "tsx" || ext === "js" || ext === "java";
  let rest = line;
  const cIdx = rest.indexOf("//");
  let comment = "";
  if (cIdx >= 0 && !rest.slice(0, cIdx).includes('"') && !rest.slice(0, cIdx).includes("'")) {
    comment = rest.slice(cIdx);
    rest = rest.slice(0, cIdx);
  }

  const kw = /\b(import|from|export|default|const|let|var|function|return|if|else|for|while|class|new|interface|type|extends|implements|public|private|protected|async|await|try|catch|throw|null|undefined|true|false|this|as|in|of|typeof|package|@Entity|@Table|@Id|@GeneratedValue|@Column)\b/g;
  const str = /(["'`])(?:\\.|(?!\1).)*\1/g;
  const num = /\b\d+(?:\.\d+)?\b/g;

  const tokens = [];
  let i = 0;
  while (i < rest.length) {
    str.lastIndex = i;
    const sm = str.exec(rest);
    if (sm && sm.index === i) {
      tokens.push({ t: sm[0], c: "str" });
      i += sm[0].length;
      continue;
    }
    let matched = false;
    kw.lastIndex = i;
    const km = kw.exec(rest);
    if (km && km.index === i && isTs) {
      tokens.push({ t: km[0], c: "kw" });
      i += km[0].length;
      matched = true;
    }
    if (matched) continue;
    num.lastIndex = i;
    const nm = num.exec(rest);
    if (nm && nm.index === i) {
      tokens.push({ t: nm[0], c: "num" });
      i += nm[0].length;
      continue;
    }
    const nextStr = (() => { str.lastIndex = i + 1; const m = str.exec(rest); return m ? m.index : Infinity; })();
    const nextKw = (() => { kw.lastIndex = i + 1; const m = kw.exec(rest); return m ? m.index : Infinity; })();
    const nextNum = (() => { num.lastIndex = i + 1; const m = num.exec(rest); return m ? m.index : Infinity; })();
    const stop = Math.min(nextStr, nextKw, nextNum, rest.length);
    tokens.push({ t: rest.slice(i, stop), c: "" });
    i = stop;
  }
  if (comment) tokens.push({ t: comment, c: "com" });
  return tokens.length ? tokens : [{ t: "", c: "" }];
}

export const FileDetailPage = React.memo(({ repo, filePath, active }: { repo: RepoData, filePath: string | null, active: boolean }) => {
  const { data: fileData, isLoading, isError } = useLogbookContent(repo?.parseData?.owner, repo?.name, filePath || undefined);
  const isContentError = isError || (fileData && 'error' in fileData && fileData.error === true);

  const parts = (filePath || "").split("/");
  const name = parts[parts.length - 1];
  const dirs = parts.slice(0, -1);
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : "";

  const content = useMemo(() => {
    if (isContentError) return "";
    if (!fileData?.content) return isLoading ? "Loading..." : "";
    if (fileData.encoding === 'base64') {
      try { return atob(fileData.content); } catch { return fileData.content; }
    }
    return fileData.content;
  }, [fileData, isLoading, isContentError]);

  const lines = useMemo(() => (content || "").split("\n"), [content]);

  const highlightedLines = useMemo(() => lines.map((line: string, i: number) => (
    <div className="line" key={i}>
      <span className="lineno">{i + 1}</span>
      <span className="linecode">
        {highlight(line, ext.slice(1)).map((tk, j) => (
          <span key={j} className={tk.c}>{tk.t}</span>
        ))}
      </span>
    </div>
  )), [lines, ext]);

  if (!filePath) {
    return (
      <div className="page-paper is-right">
        <div className="page-inner is-right">
          <header className="page-header">
            <div className="page-section-num">
              <span className="num">04</span>
              <span>ENTRY</span>
            </div>
            <div className="page-section-title">
              <strong>FILE DETAIL</strong>
              awaiting selection
            </div>
          </header>

          <div className="file-empty">
            <div className="glyph">∅</div>
            <div className="label">NO ENTRY SELECTED</div>
            <div className="sub">
              Pick a node from the diagram on the facing page, or type into the search index above.
            </div>
          </div>

          <footer className="page-footer">
            <span className="page-num-stamp">— 05 —</span>
            <span>Section / Entry</span>
          </footer>
        </div>
      </div>
    );
  }

  const fileGithubUrl = fileData?.html_url || (repo?.full_name ? `https://github.com/${repo.full_name}/blob/${repo.parseData?.defaultBranch || 'main'}/${filePath}` : null);

  return (
    <div className="page-paper is-right">
      <div className="page-inner is-right">
        <header className="page-header">
          <div className="page-section-num">
            <span className="num">04</span>
            <span>ENTRY</span>
          </div>
          <div className="page-section-title">
            <strong>FILE DETAIL</strong>
            {fileData?.size ?? "—"}B · sha {fileData?.sha?.slice(0, 7) ?? "—"}
          </div>
        </header>

        <div className="file-header-row">
          <div className="file-title-group">
            <div className="file-breadcrumbs">
              <span className="crumb">{repo?.parseData?.owner}/{repo?.name}</span>
              <span className="sep">/</span>
              {dirs.map((d, i) => (
                <Fragment key={i}>
                  <span className="crumb">{d}</span>
                  <span className="sep">/</span>
                </Fragment>
              ))}
              <span className="crumb last">{name}</span>
            </div>

            <div className="file-type-badge">{ext.slice(1).toUpperCase() || 'FILE'}</div>
            <h2 className="file-name">
              {base}<span className="ext">{ext}</span>
            </h2>
          </div>
          {fileGithubUrl && (
            <a
              href={fileGithubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="github-link-btn"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
              </svg>
              <span>VIEW ON GITHUB</span>
              <ExternalLink size={11} strokeWidth={2.5} />
            </a>
          )}
        </div>

        <div className="file-meta-grid">
          <div className="file-meta">
            <div className="k">Size</div>
            <div className="v">{fileData?.size ?? "—"} B</div>
          </div>
          <div className="file-meta">
            <div className="k">Type</div>
            <div className="v">{ext || "—"}</div>
          </div>
          <div className="file-meta">
            <div className="k">SHA</div>
            <div className="v">{fileData?.sha?.slice(0, 10) ?? "—"}</div>
          </div>
          <div className="file-meta">
            <div className="k">Encoding</div>
            <div className="v">utf-8</div>
          </div>
        </div>

        <div className="file-code">
          <div className="file-code-inner">
            <pre>
              {isContentError ? (
                <div style={{ padding: '24px', color: 'var(--ink-fade)', textAlign: 'center', fontFamily: 'Pretendard, sans-serif', fontSize: '13.5px', letterSpacing: '0.02em' }}>
                  존재하지 않는 파일이거나 디렉토리입니다.
                </div>
              ) : active ? (
                highlightedLines
              ) : (
                <div style={{ padding: '20px', color: 'var(--ink-fade)' }}>Loading code entry...</div>
              )}
            </pre>
          </div>
        </div>

        <footer className="page-footer">
          <span className="page-num-stamp">— 05 —</span>
          <span>Section / Entry</span>
        </footer>
      </div>
    </div>
  );
});
