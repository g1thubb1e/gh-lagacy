// src/features/profile/components/star/StarObject.tsx
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Shadow, Center, useAnimations } from '@react-three/drei';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useStarInteractionStore } from '../../stores/starInteractionStore';
import StarLabel from './StarLabel';

interface Repo {
  name: string;
  stars: number;
  url: string;
  language: string;
}

interface StarObjectProps {
  position?: [number, number, number];
  repo?: Repo;
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

const MOCK_TOP_REPO: Repo = {
  name: 'awesome-project',
  stars: 312,
  url: 'https://github.com/',
  language: 'TypeScript',
};

useGLTF.preload('/star.glb');

export default function StarObject({ position, repo = MOCK_TOP_REPO, characterRef: _characterRef }: StarObjectProps) {
  const dev = useDevControls('StarObject', {
    posX: { value: -6.8, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: 1.8, min: -10, max: 10, step: 0.1 },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];

  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF('/star.glb');
  const { actions } = useAnimations(animations, groupRef);

  // ✅ store에서 mode 읽기
  const mode = useStarInteractionStore((s) => s.mode);
  const isInZone = mode === 'inZone';
  const showLabel = mode === 'inZone' || mode === 'closeup';

  const cloned = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    if (actions.starAction) {
      actions.starAction.reset().play();
    }
  }, [actions]);

  // zone 진입 시 별 살짝 밝게
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;

      if (mesh.name === 'Plane006' || mesh.name === 'Plane006_1') {
        mesh.material = (mesh.material as THREE.Material).clone();
        return;
      }
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color?.set(showLabel ? '#ffe566' : '#ffd700');
      mat.emissive?.set(showLabel ? '#ffaa00' : '#ff8800');
      mat.emissiveIntensity = showLabel ? 1.2 : 0.5;
      mat.needsUpdate = true;
    });
  }, [cloned, showLabel]);

  return (
    <group position={finalPosition}>
      <Shadow position={[0, -0.89, 0]} scale={0.6} opacity={0.25} color="#fff099" />
      <Center>
        <group rotation={[-0.1, 0, 0]}>
          <group ref={groupRef}>
            <primitive object={cloned} scale={1.8} />
          </group>
        </group>
      </Center>

      {/* ✅ store mode 기반 - hover 인터랙션 mesh 제거됨 */}
      <group visible={showLabel}>
        <StarLabel
          starPosition={[0, 0, 0]}
          repoName={repo.name}
          active={showLabel}
          showPressE={isInZone} // ✅ closeup일 땐 press E 숨김
        />
      </group>
    </group>
  );
}
