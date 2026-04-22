import type { RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { sleep, STEPS, SPIN_CHARS } from '../utils';

export function useAuthSequence(
  btnRef: RefObject<HTMLButtonElement | null>,
  scanSweepRef: RefObject<HTMLDivElement | null>,
  glitchFlashRef: RefObject<HTMLDivElement | null>,
  viewPromptRef: RefObject<HTMLDivElement | null>,
  viewLoadingRef: RefObject<HTMLDivElement | null>,
  intervalsRef: RefObject<number[]>,
  cancelledRef: RefObject<boolean>,
  bootCancelledRef: RefObject<boolean>
) {
  const navigate = useNavigate();

  const handleAuth = async () => {
    bootCancelledRef.current = true; // ✨ 바로 부트 애니메이션 종료
    const btn = btnRef.current;
    const scan = scanSweepRef.current;
    const glitch = glitchFlashRef.current;
    const prompt = viewPromptRef.current;
    const loading = viewLoadingRef.current;
    if (!btn || !scan || !glitch || !prompt || !loading) return;

    btn.disabled = true;

    // 1. 스캔 + 글리치 (지이잉)
    scan.classList.remove('is-active');
    glitch.classList.remove('is-active');
    void scan.offsetWidth;
    void glitch.offsetWidth;
    scan.classList.add('is-active');
    glitch.classList.add('is-active');

    // 2. 프롬프트 페이드 아웃
    await sleep(420);
    if (cancelledRef.current) return;
    prompt.classList.remove('opacity-100');
    prompt.classList.add('opacity-0', 'pointer-events-none');
    await sleep(180);
    if (cancelledRef.current) return;

    // 3. 로딩 뷰 준비 및 활성화
    loading.innerHTML = '';
    loading.classList.remove('opacity-0', 'pointer-events-none');
    loading.classList.add('opacity-100');

    const addLine = (parent: HTMLElement, cls: string, inner = '') => {
      const el = document.createElement('div');
      el.className = 'login-line ' + cls;
      el.innerHTML = inner;
      parent.appendChild(el);
      requestAnimationFrame(() => el.classList.add('is-vis'));
      return el;
    };

    addLine(loading, 'is-prompt-m', '<span class="login-acc-m">auth.granted</span> · initializing universe...');
    await sleep(220);
    if (cancelledRef.current) return;

    // 4. 각 스텝 순회 (로딩바 없음)
    for (let i = 0; i < STEPS.length; i++) {
      if (cancelledRef.current) return;
      const s = STEPS[i];
      const sLine = addLine(loading, 'is-out', `<span class="login-acc-c">${SPIN_CHARS[0]}</span> ${s.msg}`);
      sLine.classList.add('is-vis');

      let si = 0;
      const spinId = window.setInterval(() => {
        si = (si + 1) % SPIN_CHARS.length;
        sLine.innerHTML = `<span class="login-acc-c">${SPIN_CHARS[si]}</span> ${s.msg}`;
      }, 80);
      if (intervalsRef.current) {
        intervalsRef.current.push(spinId);
      }

      await sleep(900 + i * 150);

      clearInterval(spinId);
      if (cancelledRef.current) return;
      sLine.innerHTML = `<span class="login-acc-g">${s.done}</span>`;
      await sleep(120);
    }

    if (cancelledRef.current) return;
    await sleep(200);
    addLine(loading, 'is-blank');
    const finalLine = addLine(loading, 'is-ok');
    finalLine.classList.add('is-vis');

    const text = '🚀 우주 탐험을 시작합니다... launching';
    for (let i = 0; i < text.length; i++) {
      if (cancelledRef.current) return;
      finalLine.innerHTML = text.slice(0, i + 1) + '<span class="login-cursor"></span>';
      await sleep(30 + Math.random() * 15);
    }
    if (cancelledRef.current) return;
    finalLine.innerHTML = text;

    await sleep(300);
    if (cancelledRef.current) return;
    addLine(loading, 'is-dim', '# redirecting to your GitHub universe');

    await sleep(900);
    if (cancelledRef.current) return;
    navigate('/profile');
  };

  return handleAuth;
}
