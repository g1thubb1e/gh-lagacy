import { describe, it, expect } from 'vitest';
import { parseGithubRepo, toFriendlyErrorMessage } from './github';

describe('parseGithubRepo', () => {
  it('owner/repo 형식을 올바르게 파싱한다', () => {
    expect(parseGithubRepo('facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseGithubRepo('  google/angular  ')).toEqual({ owner: 'google', repo: 'angular' });
  });

  it('github.com/owner/repo 형식을 올바르게 파싱한다', () => {
    expect(parseGithubRepo('github.com/facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseGithubRepo('www.github.com/facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('http/https 프로토콜이 있는 전체 URL을 올바르게 파싱한다', () => {
    expect(parseGithubRepo('https://github.com/facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseGithubRepo('http://github.com/facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseGithubRepo('https://www.github.com/facebook/react')).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('하위 경로가 있는 전체 URL을 올바르게 파싱한다', () => {
    expect(parseGithubRepo('https://github.com/facebook/react/tree/main/packages')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseGithubRepo('https://github.com/facebook/react/issues/123')).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('끝에 슬래시가 있는 경로를 올바르게 파싱한다', () => {
    expect(parseGithubRepo('facebook/react/')).toEqual({ owner: 'facebook', repo: 'react' });
    expect(parseGithubRepo('https://github.com/facebook/react///')).toEqual({ owner: 'facebook', repo: 'react' });
  });

  it('잘못된 형식이면 null을 반환한다', () => {
    expect(parseGithubRepo('react')).toBeNull();
    expect(parseGithubRepo('https://google.com')).toBeNull();
    expect(parseGithubRepo('github.com/')).toBeNull();
    expect(parseGithubRepo('')).toBeNull();
    expect(parseGithubRepo('   ')).toBeNull();
  });
});

describe('toFriendlyErrorMessage', () => {

  it('404 및 FAILURE 에러 메시지를 올바르게 변환한다', () => {
    expect(toFriendlyErrorMessage('API 404: Not Found')).toContain('존재하지 않거나');
    expect(toFriendlyErrorMessage({ message: 'Request failed with status code 404' })).toContain('존재하지 않거나');
  });

  it('403 Rate Limit 에러 메시지를 올바르게 변환한다', () => {
    expect(toFriendlyErrorMessage('API 403: Forbidden - Rate Limit Exceeded')).toContain('호출 횟수 제한');
  });

  it('네트워크 에러 또는 백엔드 에러 메시지를 올바르게 변환한다', () => {
    expect(toFriendlyErrorMessage('Failed to fetch')).toContain('서버와 연결');
    expect(toFriendlyErrorMessage('Received HTML instead of JSON')).toContain('서버와 연결');
  });
});
