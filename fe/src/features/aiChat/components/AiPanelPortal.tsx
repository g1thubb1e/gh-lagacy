import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAiPanel } from "../hooks/useAiPanel";
import { AiPanel } from "./AiPanel";
import type { RepoData } from "../../../types/github";

/** /explorer/:owner/:repo 경로에서 owner/repo 추출 */
function parseExplorerPath(pathname: string): { owner?: string; repo?: string } {
  const match = pathname.match(/^\/explorer\/([^/]+)\/([^/]+)\/?$/);
  if (!match) return {};
  return { owner: match[1], repo: match[2] };
}

export function AiPanelPortal() {
  const { isOpen, close } = useAiPanel();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();

  if (!isOpen) return null;

  const { owner, repo } = parseExplorerPath(pathname);
  let repoUuid: string | undefined;
  if (owner && repo) {
    const cached = queryClient.getQueryData<RepoData[]>([
      'github-repos',
      `${owner}/${repo}`,
      false,
    ]);
    repoUuid = cached?.[0]?.parseData?.repoUuid;
  }

  return createPortal(
    <AiPanel onClose={close} repoUuid={repoUuid} />,
    document.body,
  );
}
