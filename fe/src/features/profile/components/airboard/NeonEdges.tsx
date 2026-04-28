import { useMemo } from 'react';
import * as THREE from 'three';
import {
  NEON_BAR_LENGTH,
  NEON_BAR_THICKNESS,
  NEON_BAR_OFFSET,
  NEON_BAR_Y,
  NEON_EMISSIVE_INTENSITY,
  NEON_COLOR_CYAN,
  NEON_COLOR_PINK,
} from '../../constants/constants';

type NeonStyle = 'alternate' | 'corner-accent' | 'cyan-only';

interface NeonEdgesProps {
  style?: NeonStyle;
}

const SPHERE_RADIUS = NEON_BAR_THICKNESS * 0.55;

const CORNER_POSITIONS: [number, number, number][] = [
  [+NEON_BAR_OFFSET, NEON_BAR_Y, +NEON_BAR_OFFSET],
  [-NEON_BAR_OFFSET, NEON_BAR_Y, +NEON_BAR_OFFSET],
  [+NEON_BAR_OFFSET, NEON_BAR_Y, -NEON_BAR_OFFSET],
  [-NEON_BAR_OFFSET, NEON_BAR_Y, -NEON_BAR_OFFSET],
];

function makeMat(hex: string) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: new THREE.Color(hex),
    emissiveIntensity: NEON_EMISSIVE_INTENSITY,
    toneMapped: false,
  });
}

export default function NeonEdges({ style = 'alternate' }: NeonEdgesProps) {
  const cyanMat = useMemo(() => makeMat(NEON_COLOR_CYAN), []);
  const pinkMat = useMemo(() => makeMat(NEON_COLOR_PINK), []);

  const frontBackMat = cyanMat;
  const leftRightMat = style === 'alternate' ? pinkMat : cyanMat;
  const cornerMat = style === 'corner-accent' ? pinkMat : cyanMat;

  return (
    <group>
      {/* 앞면 */}
      <mesh position={[0, NEON_BAR_Y, +NEON_BAR_OFFSET]} material={frontBackMat}>
        <boxGeometry args={[NEON_BAR_LENGTH, NEON_BAR_THICKNESS, NEON_BAR_THICKNESS]} />
      </mesh>

      {/* 뒷면 */}
      <mesh position={[0, NEON_BAR_Y, -NEON_BAR_OFFSET]} material={frontBackMat}>
        <boxGeometry args={[NEON_BAR_LENGTH, NEON_BAR_THICKNESS, NEON_BAR_THICKNESS]} />
      </mesh>

      {/* 좌측 */}
      <mesh position={[-NEON_BAR_OFFSET, NEON_BAR_Y, 0]} material={leftRightMat}>
        <boxGeometry args={[NEON_BAR_THICKNESS, NEON_BAR_THICKNESS, NEON_BAR_LENGTH]} />
      </mesh>

      {/* 우측 */}
      <mesh position={[+NEON_BAR_OFFSET, NEON_BAR_Y, 0]} material={leftRightMat}>
        <boxGeometry args={[NEON_BAR_THICKNESS, NEON_BAR_THICKNESS, NEON_BAR_LENGTH]} />
      </mesh>

      {/* 모서리구체 */}
      {CORNER_POSITIONS.map((pos, i) => (
        <mesh key={i} position={pos} material={cornerMat}>
          <sphereGeometry args={[SPHERE_RADIUS, 16, 16]} />
        </mesh>
      ))}
    </group>
  );
}
