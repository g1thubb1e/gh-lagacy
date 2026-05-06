export class SessionExpiredError extends Error {
  constructor() {
    super('세션이 만료되었습니다');
    this.name = 'SessionExpiredError';
  }
}
