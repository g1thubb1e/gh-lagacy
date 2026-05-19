/**
 * Parses a GitHub repository input string.
 * Supports:
 * - owner/repo
 * - github.com/owner/repo
 * - https://github.com/owner/repo
 * - http://github.com/owner/repo
 * - www.github.com/owner/repo
 * - https://github.com/owner/repo/tree/branch
 * - and other subpaths or trailing slashes
 */
export function parseGithubRepo(input: string): { owner: string; repo: string } | null {
  let cleanInput = input.trim();
  
  // Remove protocols and domain (http, https, www, github.com)
  cleanInput = cleanInput.replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '');
  
  // Remove trailing slashes
  cleanInput = cleanInput.replace(/\/+$/, '');
  
  // Now we should have "owner/repo" or "owner/repo/..."
  const parts = cleanInput.split('/');
  if (parts.length >= 2) {
    const owner = parts[0];
    const repo = parts[1];
    if (owner && repo) {
      return { owner: owner.trim(), repo: repo.trim() };
    }
  }
  
  return null;
}
