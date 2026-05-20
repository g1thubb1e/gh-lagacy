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

/**
 * Converts a technical error message into a user-friendly Korean message.
 */
export function toFriendlyErrorMessage(error: unknown): string {
  if (!error) return '알 수 없는 오류가 발생했습니다.';
  
  const message = typeof error === 'string' 
    ? error 
    : (error as { message?: string }).message || String(error);

  if (message.includes('404') || message.includes('FAILURE') || message.includes('Not Found') || message.includes('존재하지 않는 레포지토리')) {
    return '존재하지 않거나 접근 권한이 없는(Private) 저장소입니다. 주소를 다시 확인해 주세요!';
  }
  if (message.includes('403') || message.includes('Rate Limit') || message.includes('rate limit')) {
    return 'GitHub API 호출 횟수 제한을 초과했습니다. 잠시 후 다시 시도해 주세요.';
  }
  if (message.includes('401') || message.includes('Unauthorized')) {
    return '인증이 만료되었습니다. 다시 로그인하여 진행해 주세요.';
  }
  if (
    message.includes('500') || 
    message.includes('502') || 
    message.includes('503') || 
    message.includes('504') || 
    message.includes('Internal Server Error')
  ) {
    return '존재하지 않거나 접근 권한이 없는(Private) 저장소입니다. 주소를 다시 확인해 주세요.';
  }
  if (
    message.includes('Failed to fetch') || 
    message.includes('NetworkError') || 
    message.includes('Received HTML instead of JSON') ||
    message.includes('Check if backend is running')
  ) {
    return '서버와 연결을 시도하는 중에 실패했습니다. 인터넷 상태 또는 서버 구동 여부를 확인해 주세요.';
  }
  
  return message;
}
