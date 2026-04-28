// src/features/login/useAuthSequence.ts
import type { RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { sleep } from '../utils/loginUtils';

export function useAuthSequence(
  btnRef: RefObject<HTMLButtonElement | null>,
  scanSweepRef: RefObject<HTMLDivElement | null>,
  glitchFlashRef: RefObject<HTMLDivElement | null>,
  viewPromptRef: RefObject<HTMLDivElement | null>,
  cancelledRef: RefObject<boolean>,
  bootCancelledRef: RefObject<boolean>,
) {
  const navigate = useNavigate();

  const handleAuth = async () => {
    bootCancelledRef.current = true;
    const btn = btnRef.current;
    const scan = scanSweepRef.current;
    const glitch = glitchFlashRef.current;
    const prompt = viewPromptRef.current;

    if (!btn || !scan || !glitch || !prompt) return;

    btn.disabled = true;

    scan.classList.remove('is-active');
    glitch.classList.remove('is-active');
    void scan.offsetWidth;
    void glitch.offsetWidth;
    scan.classList.add('is-active');
    glitch.classList.add('is-active');

    await sleep(420);
    if (cancelledRef.current) return;
    prompt.classList.remove('opacity-100');
    prompt.classList.add('opacity-0', 'pointer-events-none');

    await sleep(700);
    if (cancelledRef.current) return;

    // 프로필 페이지로 바로 이동하되, 로딩 화면 오버레이를 띄우도록 state 전달
    navigate('/profile', { state: { showLoading: true } });
  };

  return handleAuth;
}
