// src/features/login/loginUtils.ts
import type { Step } from '../types/loginTypes';

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const SPIN_CHARS = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
export const GLITCH_CHARS = '▓▒░█▄▀■□◆';
export const STAR_COUNT = 300;

export const STEPS: Step[] = [
  { msg: 'GitHub OAuth 서버 접속 중...', done: '✓ OAuth 인증 완료' },
  { msg: '저장소 목록 스캔 중...', done: '✓ 저장소 데이터 수신 완료' },
  { msg: '3D 우주 좌표 계산 중...', done: '✓ 우주 렌더러 준비 완료' },
];
