// src/components/profile/Airboard.tsx

import { useMemo } from 'react';
import * as THREE from 'three';
import { BOARD_W, BOARD_D, BOARD_H } from '../../constants';
import { createHoverDeckTexture } from './textureUtils';

const DECK_W = BOARD_W;
const DECK_D = BOARD_D;
const DECK_H = BOARD_H;

// 네온 튜브 색상 — 파란 계열
const NEON_BLUE = '#00aaff';
const NEON_DEEP_BLUE = '#0066ff';

// 네온 튜브 재질 (발광)
const neonTubeMaterial = {
  color: NEON_BLUE,
  emissive: NEON_BLUE,
  emissiveIntensity: 3,
  toneMapped: false,
};

// 시안 인레이 라인 재질 (호버 추진 그릴 느낌, 살짝만 발광)
const cyanInlayMaterial = {
  color: NEON_BLUE,
  emissive: NEON_BLUE,
  emissiveIntensity: 0.6, // 메인 튜브의 1/5 — 보조 역할이라 절제
  toneMapped: false,
};

export default function Airboard() {
  // 데크 텍스쳐 — 컴포넌트당 한 번만 생성
  const deckTexture = useMemo(() => createHoverDeckTexture(512), []);

  // 상판 가장자리 튜브 위치
  const tubeY = DECK_H / 2 + 0.02;
  const tubeRadius = 0.04;

  // 시안 인레이 라인: 메인 튜브 안쪽으로 살짝 들어와서 호버 그릴 느낌
  const inlayInset = 0.4; // 가장자리에서 안쪽으로 들어오는 거리
  const inlayY = DECK_H / 2 + 0.005; // 보드 표면에 거의 붙음
  const inlayThickness = 0.02;
  const inlayHeight = 0.005;

  return (
    <group position={[0, 0, 0]}>
      {/* ===== 상판: 메탈 패널 데크 ===== */}
      <mesh receiveShadow>
        <boxGeometry args={[DECK_W, DECK_H, DECK_D]} />
        <meshStandardMaterial map={deckTexture} color="#5a6478" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* ===== 시안 인레이 라인 (호버 추진 그릴 느낌) ===== */}
      {/* 앞쪽 인레이 */}
      <mesh position={[0, inlayY, DECK_D / 2 - inlayInset]}>
        <boxGeometry args={[DECK_W - inlayInset * 2, inlayHeight, inlayThickness]} />
        <meshStandardMaterial {...cyanInlayMaterial} />
      </mesh>
      {/* 뒤쪽 인레이 */}
      <mesh position={[0, inlayY, -(DECK_D / 2 - inlayInset)]}>
        <boxGeometry args={[DECK_W - inlayInset * 2, inlayHeight, inlayThickness]} />
        <meshStandardMaterial {...cyanInlayMaterial} />
      </mesh>
      {/* 좌측 인레이 */}
      <mesh position={[-(DECK_W / 2 - inlayInset), inlayY, 0]}>
        <boxGeometry args={[inlayThickness, inlayHeight, DECK_D - inlayInset * 2]} />
        <meshStandardMaterial {...cyanInlayMaterial} />
      </mesh>
      {/* 우측 인레이 */}
      <mesh position={[DECK_W / 2 - inlayInset, inlayY, 0]}>
        <boxGeometry args={[inlayThickness, inlayHeight, DECK_D - inlayInset * 2]} />
        <meshStandardMaterial {...cyanInlayMaterial} />
      </mesh>

      {/* ===== 네온 튜브 엣지 (메인) ===== */}
      <mesh position={[0, tubeY, DECK_D / 2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_W, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>
      <mesh position={[0, tubeY, -DECK_D / 2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_W, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>
      <mesh position={[-DECK_W / 2, tubeY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_D, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>
      <mesh position={[DECK_W / 2, tubeY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_D, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>

      {/* ===== 네온 튜브 모서리 구체 ===== */}
      {[
        [DECK_W / 2, tubeY, DECK_D / 2],
        [-DECK_W / 2, tubeY, DECK_D / 2],
        [DECK_W / 2, tubeY, -DECK_D / 2],
        [-DECK_W / 2, tubeY, -DECK_D / 2],
      ].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <sphereGeometry args={[tubeRadius * 1.1, 16, 16]} />
          <meshStandardMaterial {...neonTubeMaterial} />
        </mesh>
      ))}

      {/* ===== 분위기 조명 ===== */}
      <pointLight position={[DECK_W / 2, tubeY, DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />
      <pointLight position={[-DECK_W / 2, tubeY, DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />
      <pointLight position={[DECK_W / 2, tubeY, -DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />
      <pointLight position={[-DECK_W / 2, tubeY, -DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />

      {/* 섬 아래 푸른 분위기 조명 */}
      <pointLight position={[0, -3, 0]} color={NEON_DEEP_BLUE} intensity={3} distance={8} />
    </group>
  );
}
