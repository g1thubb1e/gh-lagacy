const LOGGED_IN_USERS_KEY = 'githubble.loggedInUsers';

function getLoggedInUsers(): string[] {
  try {
    const raw = localStorage.getItem(LOGGED_IN_USERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export function hasLoggedInBefore(username: string): boolean {
  return getLoggedInUsers().includes(username);
}

export function markLoggedIn(username: string): void {
  try {
    const list = getLoggedInUsers();
    if (list.includes(username)) return;
    localStorage.setItem(LOGGED_IN_USERS_KEY, JSON.stringify([...list, username]));
  } catch {
    // 프라이빗 모드 등 localStorage 접근 불가 시 무시
  }
}
