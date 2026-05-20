// src/features/profile/components/computer/ComputerObject.tsx
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Center } from '@react-three/drei';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import ComputerLabel from './ComputerLabel';

interface ComputerObjectProps {
  position?: [number, number, number];
}

useGLTF.preload('/models/profile/computer.glb');

export default function ComputerObject({ position }: ComputerObjectProps) {
  const dev = useDevControls('ComputerObject', {
    posX: { value: -4.2, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.4, min: -2, max: 5, step: 0.1 },
    posZ: { value: -0.8, min: -10, max: 10, step: 0.1 },
    rotY: { value: -0.05, min: -Math.PI, max: Math.PI, step: 0.05 },
    scale: { value: 0.60, min: 0.1, max: 3, step: 0.05 },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];
  const finalRotation: [number, number, number] = [0, dev.rotY, 0];

  const { scene } = useGLTF('/models/profile/computer.glb');
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const outerGroupRef = useRef<THREE.Group>(null);

  const mode = useComputerInteractionStore((s) => s.mode);
  const setComputerWorldPosition = useComputerInteractionStore((s) => s.setComputerWorldPosition);
  const isInZone = mode === 'inZone';
  const showLabel = mode === 'inZone';

  // 월드 포지션 스토어 기록
  useEffect(() => {
    if (outerGroupRef.current) {
      const pos = new THREE.Vector3();
      outerGroupRef.current.getWorldPosition(pos);
      setComputerWorldPosition(pos);
    }
  }, [finalPosition, setComputerWorldPosition]);

  // material 한 번만 clone (Star 패턴 따름)
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      mesh.material = (mesh.material as THREE.Material).clone();
    });
  }, [cloned]);

  // zone 진입 시 살짝 밝게 (Star의 emissive 토글 패턴)
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.emissive) {
        mat.emissive.set(isInZone ? '#00ffff' : '#000000');
        mat.emissiveIntensity = isInZone ? 0.3 : 0.0;
      }
      mat.needsUpdate = true;
    });
  }, [cloned, isInZone]);

  return (
    <group ref={outerGroupRef} position={finalPosition} rotation={finalRotation}>
      <Center bottom>
        <primitive object={cloned} scale={dev.scale} />
      </Center>

      <group visible={showLabel}>
        <ComputerLabel
          active={showLabel}
          showPressE={isInZone}
        />
      </group>
    </group>
  );
}