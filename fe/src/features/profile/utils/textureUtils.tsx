// src/components/profile/textureUtils.ts
import * as THREE from 'three';

/**
 * 우주선 호버보드 데크 텍스쳐
 * - 다크 메탈 베이스
 * - 얇은 패널 분할 라인 (어두운, 발광 X)
 * - 미세 노이즈로 PBR 자연스러움 부여
 */
export function createHoverDeckTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 1. 베이스: 푸른빛이 도는 다크 메탈
  ctx.fillStyle = '#3d4759';
  ctx.fillRect(0, 0, size, size);

  // 2. 패널 분할 라인 (어두운 라인 — Bloom에 영향 없음)
  // 큰 패널 4분할 + 안쪽에 작은 패널들
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;

  const bigCell = size / 2; // 큰 패널 분할
  for (let i = 0; i <= size; i += bigCell) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // 작은 패널 분할 (서브 라인 — 더 얇고 흐림)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 1;
  const smallCell = size / 8;
  for (let i = 0; i <= size; i += smallCell) {
    if (i % bigCell === 0) continue; // 큰 라인과 겹치지 않게
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // 3. 미세 노이즈 (휘도 변화로 평평한 느낌 제거)
  for (let i = 0; i < 4000; i++) {
    const alpha = Math.random() * 0.06;
    const isDark = Math.random() > 0.5;
    ctx.fillStyle = isDark ? `rgba(0, 0, 0, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
  }

  // 4. 패널 모서리 리벳 (각 큰 패널 모서리에 작은 점)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  const rivetOffset = 12;
  const rivetSize = 3;
  for (let y = 0; y <= size; y += bigCell) {
    for (let x = 0; x <= size; x += bigCell) {
      // 모서리 안쪽으로 약간 들어온 위치에 리벳
      const positions = [
        [x + rivetOffset, y + rivetOffset],
        [x - rivetOffset, y + rivetOffset],
        [x + rivetOffset, y - rivetOffset],
        [x - rivetOffset, y - rivetOffset],
      ];
      positions.forEach(([rx, ry]) => {
        if (rx > 0 && rx < size && ry > 0 && ry < size) {
          ctx.fillRect(rx - rivetSize / 2, ry - rivetSize / 2, rivetSize, rivetSize);
        }
      });
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2); // 12x12 보드에 2x2 타일링
  texture.anisotropy = 4; // 비스듬한 시점에서 또렷하게
  return texture;
}
