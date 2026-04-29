// src/features/login/useStarfield.ts
import { useEffect, type RefObject } from 'react';
import type { Star } from '../types/loginTypes';
import { STAR_COUNT } from '../utils/loginUtils';

export function useStarfield(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  nebulasRef: RefObject<HTMLDivElement | null>,
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let stars: Star[] = [];
    let rafId = 0;
    let mouseX = 0;
    let mouseY = 0;
    let realMouseX = window.innerWidth / 2;
    let realMouseY = window.innerHeight / 2;

    // [리팩토링] 네뷸라 DOM 요소 탐색(querySelectorAll)을 렌더링 루프 안에서 매 프레임 하지 않고, 시작할 때 한 번만 캐싱합니다.
    const nebulaEls = nebulasRef.current
      ? Array.from(nebulasRef.current.querySelectorAll<HTMLElement>('[data-nebula]'))
      : [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      // 화면 밖 여백을 두어 패럴랙스 시 가장자리 별이 갑자기 나타나는 것 방지
      stars = Array.from({ length: STAR_COUNT }, () => ({
        x: Math.random() * (canvas.width + 200) - 100,
        y: Math.random() * (canvas.height + 200) - 100,
        r: Math.random() * 1.3 + 0.2,
        o: Math.random() * 0.55 + 0.35,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.004 + 0.001,
        color: Math.random() < 0.12 ? '#a0d4ff' : Math.random() < 0.08 ? '#ffddb0' : '#ffffff',
      }));
    };

    // [리팩토링] 렌더링 루프(tick) 밖에서 미리 상수(거리의 제곱, 2PI)를 계산해두어 불필요한 반복 연산을 대폭 줄입니다.
    const MAX_DIST_SQ = 200 * 200;
    const TWO_PI = Math.PI * 2;

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const t = Date.now() * 0.001;

      // [리팩토링] 마우스 움직임 이벤트 안이 아니라, 화면을 그리는 주기에 맞춰(requestAnimationFrame) DOM을 조작해 버벅임을 막습니다.
      // 캐싱된 네뷸라 엘리먼트 사용
      for (let i = 0; i < nebulaEls.length; i++) {
        const factor = (i + 1) * 150;
        nebulaEls[i].style.transform = `translate(${mouseX * factor}px, ${mouseY * factor}px)`;
      }

      // [리팩토링] 배열 메서드(forEach)보다 V8 엔진에서 실행 속도가 더 빠른 기본 for 루프를 사용하여 프레임 드랍을 방어합니다.
      const len = stars.length;
      for (let i = 0; i < len; i++) {
        const s = stars[i];
        const px = s.x + mouseX * s.r * 80;
        const py = s.y + mouseY * s.r * 80;

        // [리팩토링] 거리를 구할 때 무거운 루트(Math.sqrt) 연산을 완전히 제거하고, x와 y 차이의 제곱값만으로 거리를 비교합니다.
        const dx = px - realMouseX;
        const dy = py - realMouseY;
        const distSq = dx * dx + dy * dy;

        let glowBoost = 0;
        let sizeBoost = 0;

        if (distSq < MAX_DIST_SQ) {
          // [리팩토링] 루트 없이 거리의 제곱 비율을 그대로 사용하는 자연스러운 빛 감쇠(Quadratic falloff) 공식을 적용합니다.
          const intensity = 1 - distSq / MAX_DIST_SQ;
          glowBoost = intensity * 0.7;
          sizeBoost = intensity * 2.5;
        }

        const baseAlpha = s.o * (0.65 + 0.35 * Math.sin(t * s.speed * 60 + s.phase));

        // [리팩토링] CPU를 엄청나게 소모하는 shadowBlur를 버리고, 반투명한 원(Alpha)을 한 겹 더 크게 그려서 가볍고 우아한 120fps 빛번짐을 구현합니다.
        // 글로우 헤일로 (가까운 별만)
        if (sizeBoost > 0) {
          ctx.beginPath();
          ctx.arc(px, py, s.r + sizeBoost * 3, 0, TWO_PI);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = glowBoost * 0.3;
          ctx.fill();
        }

        // 본 별
        ctx.beginPath();
        ctx.arc(px, py, s.r + sizeBoost, 0, TWO_PI);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.min(1, baseAlpha + glowBoost);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    resize();
    tick();
    window.addEventListener('resize', resize);

    const handleMove = (e: MouseEvent) => {
      // 실제 마우스 픽셀 좌표 (빛번짐용)
      realMouseX = e.clientX;
      realMouseY = e.clientY;

      // 마우스 위치를 -0.5 ~ 0.5 사이로 정규화 (패럴랙스용)
      mouseX = e.clientX / window.innerWidth - 0.5;
      mouseY = e.clientY / window.innerHeight - 0.5;
    };

    // [리팩토링] mousemove 이벤트 안에서는 무거운 로직 없이 오직 '좌표 변수 업데이트'만 수행하여 메인 스레드 병목을 제거합니다.
    document.addEventListener('mousemove', handleMove);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove', handleMove);
    };
  }, [canvasRef, nebulasRef]);
}
