// src/features/profile/ProjectBox.tsx

import { useGLTF, Text } from '@react-three/drei';
import { useMemo } from 'react';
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

export default function ProjectBox({ position = [0, 0, 0], count = 0 }: ProjectBoxProps) {
  const path = getAssetPath(count);
  return (
    <group position={position}>
      {/* 바닥 데칼: 시안 라인 박스 + 코너 마커 */}
      {/* <CargoZoneDecal /> */}

      {/* 박스 모델 */}
      {path && <BoxModel path={path} />}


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
