// src/features/profile/utils/textureUtils.tsx
import * as THREE from 'three';

/**
 * 외부 픽셀아트 PNG를 로드하고 선명도 보존 설정을 적용한 텍스처를 반환합니다.
 *
 * R3F 컴포넌트 내부라면 `useTexture('/assets/airboard-pattern.png')` 후
 * 아래와 동일한 필터 설정을 직접 적용하는 편이 Suspense 통합에 더 적합합니다.
 * 컴포넌트 외부 혹은 명령형 초기화가 필요한 경우 이 함수를 사용하세요.
 */
export function loadPixelArtTexture(url: string): THREE.Texture {
  const loader = new THREE.TextureLoader();
  // load()는 텍스처 객체를 즉시 반환하고, 이미지 로드 완료 후 onLoad에서 설정을 덮어씀
  const texture = loader.load(url, (tex) => {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 1;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  });
  return texture;
}

/**
 * 에어보드 데크 전체를 꽉 채우는 거대 회로 문양을 생성합니다.
 * 선 굵기와 텍스트 크기를 대폭 키워 12m 보드 전체에 디자인이 퍼지게 합니다.
 */
export function createHoverDeckTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 1. 베이스 바탕 (은색 재질과 합성될 흰색 배경)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  // 2. 전체를 가로지르는 굵은 구조선 (메인 프레임 느낌)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
  ctx.lineWidth = 80; // 아주 굵게 설정하여 면 분할 효과 부여

  // 십자형 대형 구조선
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.stroke();

  // 3. 네 모서리 끝까지 뻗어나가는 회로 (Spreading detail)
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.lineWidth = 15;

  const drawMajorLine = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    // 끝점에 노드 포인트
    ctx.beginPath();
    ctx.arc(x2, y2, 25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
    ctx.fill();
  };

  // 캔버스 끝(0, size)을 터치하여 전체에 퍼지게 함
  drawMajorLine(0, 0, 350, 350);
  drawMajorLine(size, 0, size - 350, 350);
  drawMajorLine(0, size, 350, size - 350);
  drawMajorLine(size, size, size - 350, size - 350);

  // 4. 거대한 식별 텍스트 (Visible Scale)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.font = 'bold 110px Arial'; // 기존보다 3배 가까이 키움
  ctx.textAlign = 'center';
  ctx.fillText('GH-SYSTEM-A4', size / 2, size * 0.4);

  ctx.font = 'bold 60px Arial';
  ctx.fillText('CORE NEURAL INTERFACE', size / 2, size * 0.6);

  // 5. 하단 바코드 및 데이터 시퀀스 (밀도감 부여)
  for (let i = 0; i < 24; i++) {
    ctx.fillRect(100 + i * 35, size - 150, 15, 100);
  }

  const texture = new THREE.CanvasTexture(canvas);

  // 텍스트가 뭉개지지 않도록 설정
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.repeat.set(1, 1);
  texture.anisotropy = 16; // 비스듬한 각도에서도 선명하게 유지

  return texture;
}
