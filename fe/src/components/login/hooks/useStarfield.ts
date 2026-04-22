import { useEffect, type RefObject } from 'react';
import type { Star } from '../types';
import { STAR_COUNT } from '../utils';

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

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const t = Date.now() * 0.001;
      
      stars.forEach((s) => {
        ctx.beginPath();
        const px = s.x + mouseX * s.r * 80; 
        const py = s.y + mouseY * s.r * 80;
        
        // 마우스와의 거리 계산
        const dx = px - realMouseX;
        const dy = py - realMouseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // 마우스 근처(반경 200px)에 있는 별 크기 및 밝기(Glow) 증폭
        const maxDist = 200;
        let glowBoost = 0;
        let sizeBoost = 0;
        
        if (dist < maxDist) {
          const intensity = 1 - dist / maxDist; // 0 ~ 1
          glowBoost = intensity * 0.7; // 투명도 추가
          sizeBoost = intensity * 2.5; // 크기 추가
        }

        ctx.arc(px, py, s.r + sizeBoost, 0, Math.PI * 2);
        
        // 빛번짐 효과
        if (sizeBoost > 0) {
          ctx.shadowBlur = sizeBoost * 8;
          ctx.shadowColor = s.color;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.fillStyle = s.color;
        const baseAlpha = s.o * (0.65 + 0.35 * Math.sin(t * s.speed * 60 + s.phase));
        ctx.globalAlpha = Math.min(1, baseAlpha + glowBoost);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0; // 초기화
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
      mouseX = (e.clientX / window.innerWidth - 0.5);
      mouseY = (e.clientY / window.innerHeight - 0.5);

      // 성운(Nebula)은 별보다 더 큰 폭으로 움직이도록 설정
      const nebulaEls = nebulasRef.current?.querySelectorAll<HTMLElement>('[data-nebula]');
      nebulaEls?.forEach((n, i) => {
        const factor = (i + 1) * 150; // 움직임 폭 증폭 (기존은 눈에 띄지 않았음)
        n.style.transform = `translate(${mouseX * factor}px, ${mouseY * factor}px)`;
      });
    };
    document.addEventListener('mousemove', handleMove);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('mousemove', handleMove);
    };
  }, [canvasRef, nebulasRef]);
}
