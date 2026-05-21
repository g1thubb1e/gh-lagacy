// src/features/profile/components/computer/ComputerObject.tsx
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Center } from '@react-three/drei';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import { useOutlineStore } from '../../stores/outlineStore';
import ComputerLabel from './ComputerLabel';
import HitboxZone from '../star/HitboxZone';
import CollisionBox from '../CollisionBox';

interface ComputerObjectProps {
  position?: [number, number, number];
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

useGLTF.preload('/models/profile/computer.glb');

export default function ComputerObject({ position, characterRef }: ComputerObjectProps) {
  const dev = useDevControls('ComputerObject', {
    posX: { value: -4.4, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.0, min: -2, max: 5, step: 0.1 },
    posZ: { value: -0.8, min: -10, max: 10, step: 0.1 },
    rotY: { value: -0.05, min: -Math.PI, max: Math.PI, step: 0.05 },
    scale: { value: 0.60, min: 0.1, max: 3, step: 0.05 },
  });

  const collisionDev = useDevControls('ComputerObject Collision', {
    sizeX: { value: 1.4, min: 0.1, max: 5, step: 0.05 },
    sizeY: { value: 1.5, min: 0.1, max: 5, step: 0.05 },
    sizeZ: { value: 1.0, min: 0.1, max: 5, step: 0.05 },
    offsetX: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetY: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetZ: { value: 0, min: -2, max: 2, step: 0.05 },
    debug: { value: true },
  });

  const zone = useDevControls('ComputerZone', {
    posX: { value: 0.5, min: -5, max: 5, step: 0.1 },
    posY: { value: -0.4, min: -5, max: 5, step: 0.1 },
    posZ: { value: 0.5, min: -5, max: 5, step: 0.1 },
    sizeX: { value: 2.5, min: 0.5, max: 8, step: 0.1 },
    sizeY: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    sizeZ: { value: 2.0, min: 0.5, max: 8, step: 0.1 },
    debug: { value: false },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];
  const finalRotation: [number, number, number] = [0, dev.rotY, 0];

  const { scene } = useGLTF('/models/profile/computer.glb');
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const outerGroupRef = useRef<THREE.Group>(null);

  const mode = useComputerInteractionStore((s) => s.mode);
  const setComputerWorldPosition = useComputerInteractionStore((s) => s.setComputerWorldPosition);
  const enterComputerZone = useComputerInteractionStore((s) => s.enterZone);
  const exitComputerZone = useComputerInteractionStore((s) => s.exitZone);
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

  // Outline 적용을 위해 mesh 리스트 수집 및 zone 상태에 따라 outlineStore 업데이트
  const setSelectedMeshes = useOutlineStore((s) => s.setSelectedMeshes);
  const clearSelection = useOutlineStore((s) => s.clearSelection);
  const myMeshesRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    const meshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) meshes.push(mesh);
    });
    myMeshesRef.current = meshes;
  }, [cloned]);

  useEffect(() => {
    if (isInZone) {
      setSelectedMeshes(myMeshesRef.current);
    } else {
      const current = useOutlineStore.getState().selectedMeshes;
      if (current === myMeshesRef.current) {
        clearSelection();
      }
    }
  }, [isInZone, setSelectedMeshes, clearSelection]);

  // zone 진입 시 발광을 끄고(외곽선으로 강조), 평소에는 조금 덜 밝은 흰색 유지
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.emissive) {
        mat.emissive.set(isInZone ? '#000000' : '#888888');
        mat.emissiveIntensity = isInZone ? 0.0 : 0.15;
      }
      mat.needsUpdate = true;
    });
  }, [cloned, isInZone]);

  return (
    <>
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

        {characterRef && (
          <HitboxZone
            position={[zone.posX, zone.posY, zone.posZ]}
            size={[zone.sizeX, zone.sizeY, zone.sizeZ]}
            characterRef={characterRef}
            onEnter={enterComputerZone}
            onExit={exitComputerZone}
            debug={zone.debug}
          />
        )}
      </group>
      <CollisionBox
        position={[
          finalPosition[0] + collisionDev.offsetX,
          finalPosition[1] + collisionDev.offsetY,
          finalPosition[2] + collisionDev.offsetZ,
        ]}
        size={[collisionDev.sizeX, collisionDev.sizeY, collisionDev.sizeZ]}
        debug={collisionDev.debug}
      />
    </>
  );
}