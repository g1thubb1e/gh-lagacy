// src/features/login/useBootAnimation.ts
import { useEffect, type RefObject } from 'react';
import { sleep, GLITCH_CHARS } from '../utils/loginUtils';

export function useBootAnimation(
  heroRef: RefObject<HTMLDivElement | null>,
  viewPromptRef: RefObject<HTMLDivElement | null>,
  viewLoadingRef: RefObject<HTMLDivElement | null>,
  intervalsRef: RefObject<number[]>,
  bootCancelledRef: RefObject<boolean>,
) {
  useEffect(() => {
    let isCancelled = false;

    const addLine = (parent: HTMLElement, cls: string, inner = '') => {
      const el = document.createElement('div');
      el.className = 'login-line ' + cls;
      el.innerHTML = inner;
      parent.appendChild(el);
      requestAnimationFrame(() => el.classList.add('is-vis'));
      return el;
    };

    const typeWrite = async (el: HTMLElement, text: string, speed = 42) => {
      el.innerHTML = '';
      for (let i = 0; i < text.length; i++) {
        if (isCancelled || bootCancelledRef.current) return;
        el.innerHTML = text.slice(0, i + 1) + '<span class="login-cursor"></span>';
        await sleep(speed + Math.random() * speed * 0.5);
      }
      if (isCancelled || bootCancelledRef.current) return;
      el.innerHTML = text;
    };

    const glitchType = async (el: HTMLElement, text: string, speed = 24) => {
      for (let i = 0; i < text.length; i++) {
        if (isCancelled || bootCancelledRef.current) return;
        for (let s = 0; s < 2; s++) {
          if (isCancelled || bootCancelledRef.current) return;
          el.innerHTML =
            text.slice(0, i) +
            GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)] +
            '<span class="login-cursor"></span>';
          await sleep(28);
        }
        if (isCancelled || bootCancelledRef.current) return;
        el.innerHTML = text.slice(0, i + 1) + '<span class="login-cursor"></span>';
        await sleep(speed);
      }
      if (isCancelled || bootCancelledRef.current) return;
      el.innerHTML = text;
    };

    const boot = async () => {
      await sleep(300);
      if (isCancelled || bootCancelledRef.current) return;

      const hero = heroRef.current;
      const prompt = viewPromptRef.current;
      if (!hero || !prompt) return;

      await typeWrite(hero, '당신의 깃허브\n우주를 탐험하세요', 46);
      if (isCancelled || bootCancelledRef.current) return;
      await sleep(250);

      prompt.classList.remove('opacity-0', 'pointer-events-none');
      prompt.classList.add('opacity-100');

      const l1 = addLine(prompt, 'is-prompt');
      await glitchType(l1, 'auth --provider github --scope public_repo');
      if (isCancelled || bootCancelledRef.current) return;
      await sleep(180);

      addLine(prompt, 'is-dim', '# 공개 프로필 데이터만 요청합니다 · read-only scope');
      await sleep(200);
      if (isCancelled || bootCancelledRef.current) return;
      addLine(prompt, 'is-blank');

      addLine(prompt, 'is-out', '<span class="login-cursor"></span>');
    };

    boot();

    const intervals = intervalsRef.current;

    return () => {
      isCancelled = true;
      if (intervals) {
        intervals.forEach((id) => clearInterval(id));
        intervals.length = 0;
      }
      if (viewPromptRef.current) viewPromptRef.current.innerHTML = '';
      if (viewLoadingRef.current) viewLoadingRef.current.innerHTML = '';
    };
  }, [heroRef, viewPromptRef, viewLoadingRef, intervalsRef, bootCancelledRef]);
}
