// src/features/profile/components/star/StarObject.tsx
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Center, useAnimations } from '@react-three/drei';
import { useStarInteractionStore } from '../../stores/starInteractionStore';
import StarLabel from './StarLabel';
import StarCloseupBox from './StarCloseupBox';

import type { Repository } from '../../types/profile';

interface StarObjectProps {
  position?: [number, number, number];
  repo?: Repository;
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

const STAR_POS_DEFAULT: [number, number, number] = [-7.5, 1.5, 1.8];
const STAR_CLOSEUP_OFFSET: [number, number, number] = [-5, 0.2, -0.8];

useGLTF.preload('/models/profile/star.glb');

export default function StarObject({ position, repo, characterRef: _characterRef }: StarObjectProps) {
  const finalPosition: [number, number, number] = position ?? STAR_POS_DEFAULT;

  const groupRef = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF('/models/profile/star.glb');
  const { actions } = useAnimations(animations, groupRef);

  const mode = useStarInteractionStore((s) => s.mode);
  const isInZone = mode === 'inZone';
  const showLabel = mode === 'inZone';

  const cloned = useMemo(() => scene.clone(true), [scene]);
  const setStarWorldPosition = useStarInteractionStore((s) => s.setStarWorldPosition);
  const outerGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (outerGroupRef.current) {
      const pos = new THREE.Vector3();
      outerGroupRef.current.getWorldPosition(pos);
      setStarWorldPosition(pos);
    }
  }, [finalPosition, setStarWorldPosition]);

  useEffect(() => {
    if (actions.starAction) {
      actions.starAction.reset().play();
    }
  }, [actions]);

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
    <group ref={outerGroupRef} position={finalPosition}>
      <Center>
        <group rotation={[-0.1, 0, 0]}>
          <group ref={groupRef}>
            <primitive object={cloned} scale={3} />
          </group>
        </group>
      </Center>

      <group visible={showLabel}>
        <StarLabel
          starPosition={[0, 0, 0]}
          repoName={repo?.repoName ?? ''}
          active={showLabel}
          showPressE={isInZone}
        />
      </group>
      {mode === 'closeup' && repo && (
        <StarCloseupBox position={STAR_CLOSEUP_OFFSET} repo={repo} />
      )}
    </group>
  );
}
