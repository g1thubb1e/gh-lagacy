// src/components/profile/Airboard.tsx

import { useMemo } from 'react';
import * as THREE from 'three';
import { BOARD_W, BOARD_D, BOARD_H } from '../../constants';

const DECK_W = BOARD_W;
const DECK_D = BOARD_D;
const DECK_H = BOARD_H;

// 네온 튜브 색상 — 파란 계열
const NEON_BLUE = '#00aaff';
const NEON_DEEP_BLUE = '#0066ff';

// 돌 바닥 재질
const stoneMaterial = {
  color: '#6b6f78',
  roughness: 0.85,
  metalness: 0.1,
};

// 섬 하단 (역피라미드) 재질 — 약간 더 어두운 회색
const bedrockMaterial = {
  color: '#3d4148',
  roughness: 0.95,
  metalness: 0.05,
};

// 네온 튜브 재질 (발광)
const neonTubeMaterial = {
  color: NEON_BLUE,
  emissive: NEON_BLUE,
  emissiveIntensity: 3,
  toneMapped: false,
};

export default function Airboard() {
  // 상판 가장자리 튜브 위치 (상판 상단 약간 위)
  const tubeY = DECK_H / 2 + 0.02;
  const tubeRadius = 0.04;

  // 부유섬 아래쪽에 떠 있는 작은 바위 파편들
  const debrisPositions = useMemo(() => {
    const positions: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const distance = 3 + Math.random() * 4;
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      const y = -2 - Math.random() * 3;
      positions.push([x, y, z]);
    }
    return positions;
  }, []);

  return (
    <group position={[0, 0, 0]}>
      {/* ===== 상판: 회색 돌 바닥 ===== */}
      <mesh receiveShadow castShadow>
        <boxGeometry args={[DECK_W, DECK_H, DECK_D]} />
        <meshStandardMaterial {...stoneMaterial} />
      </mesh>

      {/* ===== 섬 하단: 뾰족한 역피라미드 ===== */}
      {/* ConeGeometry를 뒤집어서 역피라미드 형태로 */}
      <mesh position={[0, -2.5, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[Math.min(DECK_W, DECK_D) / 2.2, 4.5, 6]} />
        <meshStandardMaterial {...bedrockMaterial} />
      </mesh>

      {/* ===== 섬 하단 측면 바위 (요철 표현) ===== */}
      <mesh position={[DECK_W / 2 - 0.5, -0.4, DECK_D / 2 - 1]} castShadow>
        <boxGeometry args={[0.8, 0.6, 0.8]} />
        <meshStandardMaterial {...bedrockMaterial} />
      </mesh>
      <mesh position={[-DECK_W / 2 + 1, -0.3, -DECK_D / 2 + 0.8]} castShadow>
        <boxGeometry args={[1.0, 0.5, 0.7]} />
        <meshStandardMaterial {...bedrockMaterial} />
      </mesh>
      <mesh position={[DECK_W / 2 - 2, -0.35, -DECK_D / 2 + 0.5]} castShadow>
        <boxGeometry args={[0.7, 0.55, 0.6]} />
        <meshStandardMaterial {...bedrockMaterial} />
      </mesh>

      {/* ===== 부유하는 작은 바위 파편들 ===== */}
      {debrisPositions.map((pos, i) => (
        <mesh key={i} position={pos} castShadow>
          <boxGeometry args={[0.3 + Math.random() * 0.3, 0.3, 0.3 + Math.random() * 0.3]} />
          <meshStandardMaterial {...bedrockMaterial} />
        </mesh>
      ))}

      {/* ===== 네온 튜브 엣지 (원형 단면) ===== */}
      {/* 앞쪽 (x축 방향으로 누운 실린더) */}
      <mesh position={[0, tubeY, DECK_D / 2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_W, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>
      {/* 뒤쪽 */}
      <mesh position={[0, tubeY, -DECK_D / 2]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_W, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>
      {/* 좌측 (z축 방향으로 누운 실린더) */}
      <mesh position={[-DECK_W / 2, tubeY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_D, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>
      {/* 우측 */}
      <mesh position={[DECK_W / 2, tubeY, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[tubeRadius, tubeRadius, DECK_D, 16]} />
        <meshStandardMaterial {...neonTubeMaterial} />
      </mesh>

      {/* ===== 네온 튜브 모서리 구체 (연결부 자연스럽게) ===== */}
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

      {/* ===== 빛의 실체 (튜브 주변을 비추는 pointLight) ===== */}
      {/* 네 모서리에 은은한 파란 빛 */}
      <pointLight position={[DECK_W / 2, tubeY, DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />
      <pointLight position={[-DECK_W / 2, tubeY, DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />
      <pointLight position={[DECK_W / 2, tubeY, -DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />
      <pointLight position={[-DECK_W / 2, tubeY, -DECK_D / 2]} color={NEON_BLUE} intensity={1.5} distance={4} />

      {/* 섬 아래 푸른 분위기 조명 */}
      <pointLight position={[0, -3, 0]} color={NEON_DEEP_BLUE} intensity={3} distance={8} />
    </group>
  );
}
