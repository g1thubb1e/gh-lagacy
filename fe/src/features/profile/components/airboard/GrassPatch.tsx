import * as THREE from 'three';
import {
  GRASS_PATCH_W,
  GRASS_PATCH_D,
  GRASS_PATCH_HEIGHT,
  GRASS_PATCH_POSITION,
  FRAME_THICKNESS,
  FRAME_HEIGHT,
  SOIL_COLOR,
  FRAME_COLOR,
} from '../../constants/constants';

interface GrassPatchProps {
  position?: [number, number, number];
}

const soilMat = new THREE.MeshStandardMaterial({
  color: SOIL_COLOR,
  roughness: 0.95,
  metalness: 0,
});
const frameMat = new THREE.MeshStandardMaterial({
  color: FRAME_COLOR,
  roughness: 0.4,
  metalness: 0.7,
});

// 흙 박스: 화단 본체
const soilGeo = new THREE.BoxGeometry(GRASS_PATCH_W, GRASS_PATCH_HEIGHT, GRASS_PATCH_D);

// 앞/뒤 프레임: 모서리까지 감싸도록 W + 양쪽 두께만큼 길게
const frameLongGeo = new THREE.BoxGeometry(GRASS_PATCH_W + FRAME_THICKNESS * 2, FRAME_HEIGHT, FRAME_THICKNESS);
// 좌/우 프레임: 앞뒤 바 사이 간격만
const frameShortGeo = new THREE.BoxGeometry(FRAME_THICKNESS, FRAME_HEIGHT, GRASS_PATCH_D);

const HALF_H = GRASS_PATCH_HEIGHT / 2;
const Z_OFF = GRASS_PATCH_D / 2 + FRAME_THICKNESS / 2;
const X_OFF = GRASS_PATCH_W / 2 + FRAME_THICKNESS / 2;

export default function GrassPatch({ position = GRASS_PATCH_POSITION }: GrassPatchProps) {
  return (
    <group position={position}>
      {/* 흙 박스: 그룹 원점(데크 표면)에서 위로 솟음 */}
      <mesh geometry={soilGeo} material={soilMat} position={[0, HALF_H, 0]} receiveShadow />

      {/* 메탈 프레임 4변 — 화단 측면을 벽처럼 둘러쌈 */}
      <mesh geometry={frameLongGeo} material={frameMat} position={[0, HALF_H, +Z_OFF]} />
      <mesh geometry={frameLongGeo} material={frameMat} position={[0, HALF_H, -Z_OFF]} />
      <mesh geometry={frameShortGeo} material={frameMat} position={[+X_OFF, HALF_H, 0]} />
      <mesh geometry={frameShortGeo} material={frameMat} position={[-X_OFF, HALF_H, 0]} />
    </group>
  );
}
