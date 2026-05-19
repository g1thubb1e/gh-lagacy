// src/features/profile/ProjectBox.tsx

import { useGLTF, Text } from '@react-three/drei';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDevControls } from '../../../../hooks/useDevControls';

interface ProjectBoxProps {
  position?: [number, number, number];
  count?: number;
}

// 레포 개수 → 에셋 매핑
function getAssetPath(count: number): string | null {
  if (count <= 0) return null;
  if (count <= 2) return '/models/profile/repoList/Containers_Box_Small.glb';
  if (count <= 5) return '/models/profile/repoList/Containers_Box_Large.glb';
  if (count <= 10) return '/models/profile/repoList/Containers_Pile_Medium.glb';
  return '/models/profile/repoList/Containers_Pile_Large.glb';
}

const CYAN = '#00ffff';
const ZONE_SIZE = 1.4; // 바닥 라인 박스 크기
const CORNER_LEN = 0.25; // 코너 마커 길이

export default function ProjectBox({ position = [0, 0, 0], count = 0 }: ProjectBoxProps) {
  const path = getAssetPath(count);

  return (
    <group position={position}>
      {/* 바닥 데칼: 시안 라인 박스 + 코너 마커 */}
      <CargoZoneDecal />

      {/* 박스 모델 */}
      {path && <BoxModel path={path} />}

      {/* 상단 텍스트 */}
      <Text
        position={[0, 1.0, 0]}
        fontSize={0.13}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.008}
        outlineColor="#000000"
        textAlign="center"
      >
        {`내 레포: ${count}\n`}
      </Text>

      {/* 측면 라벨 (판넬과 동일한 톤) */}
      <Text
        position={[0, 0.02, ZONE_SIZE / 2 + 0.08]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.09}
        color={CYAN}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.004}
        outlineColor="#000000"
      >
        [ CARGO ZONE ]
      </Text>
    </group>
  );
}

function CargoZoneDecal() {
  const matRef = useRef<THREE.LineBasicMaterial>(null);

  // 판넬 외곽선처럼 미세하게 깜빡임
  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.opacity = 0.6 + Math.sin(clock.elapsedTime * 2) * 0.15;
    }
  });

  const half = ZONE_SIZE / 2;

  // 코너별 'L자' 라인 좌표 4쌍
  const corners: [number, number][][] = [
    // 좌상
    [
      [-half, -half + CORNER_LEN],
      [-half, -half],
      [-half + CORNER_LEN, -half],
    ],
    // 우상
    [
      [half - CORNER_LEN, -half],
      [half, -half],
      [half, -half + CORNER_LEN],
    ],
    // 좌하
    [
      [-half, half - CORNER_LEN],
      [-half, half],
      [-half + CORNER_LEN, half],
    ],
    // 우하
    [
      [half - CORNER_LEN, half],
      [half, half],
      [half, half - CORNER_LEN],
    ],
  ];

  return (
    <group position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {/* 4개 코너 L자 마커 */}
      {corners.map((points, i) => {
        const geo = new THREE.BufferGeometry().setFromPoints(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
        return (
          <line key={i}>
            <primitive object={geo} attach="geometry" />
            <lineBasicMaterial ref={i === 0 ? matRef : undefined} color={CYAN} transparent toneMapped={false} />
          </line>
        );
      })}

      {/* 가운데 흐릿한 가로 라인 (스캐너 느낌) */}
      <mesh>
        <planeGeometry args={[ZONE_SIZE * 0.8, 0.008]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

function BoxModel({ path }: { path: string }) {
  const { scene } = useGLTF(path);
  const cloned = useMemo(() => scene.clone(), [scene]);

  const dev = useDevControls('ProjectBox Model', {
    posX: { value: 0, min: -2, max: 2, step: 0.01 },
    posY: { value: 0, min: -2, max: 2, step: 0.01 },
    posZ: { value: 0, min: -2, max: 2, step: 0.01 },
    rotX: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    rotY: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    rotZ: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: 1, min: 0.1, max: 5, step: 0.01 },
  });

  return (
    <primitive
      object={cloned}
      position={[dev.posX, dev.posY, dev.posZ]}
      rotation={[dev.rotX, dev.rotY, dev.rotZ]}
      scale={dev.scale}
    />
  );
}

// preload (선택, 초기 깜빡임 줄이기)
useGLTF.preload('/models/profile/repoList/Containers_Box_Small.glb');
useGLTF.preload('/models/profile/repoList/Containers_Box_Large.glb');
useGLTF.preload('/models/profile/repoList/Containers_Pile_Medium.glb');
useGLTF.preload('/models/profile/repoList/Containers_Pile_Large.glb');
