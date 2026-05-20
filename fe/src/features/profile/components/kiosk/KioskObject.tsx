import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Center } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import { useOutlineStore } from '../../stores/outlineStore';
import KioskLabel from './KioskLabel';

interface KioskObjectProps {
  position?: [number, number, number];
  characterRef: React.RefObject<THREE.Group | null>;
}

useGLTF.preload('/models/profile/gridPanel.glb');

export default function KioskObject({ position }: KioskObjectProps) {
  const dev = useDevControls('KioskObject', {
    posX: { value: 3.7, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.3, min: -2, max: 5, step: 0.1 },
    posZ: { value: -2.5, min: -10, max: 10, step: 0.1 },
    rotY: { value: 1.55, min: -Math.PI, max: Math.PI, step: 0.05 },
    scale: { value: 1.0, min: 0.1, max: 3, step: 0.05 },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];
  const finalRotation: [number, number, number] = [0, dev.rotY, 0];

  const { scene } = useGLTF('/models/profile/gridPanel.glb');
  const cloned = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const outerGroupRef = useRef<THREE.Group>(null);

  const mode = useKioskInteractionStore((s) => s.mode);
  const setKioskWorldPosition = useKioskInteractionStore((s) => s.setKioskWorldPosition);
  const isInZone = mode === 'inZone';

  useEffect(() => {
    if (outerGroupRef.current) {
      const pos = new THREE.Vector3();
      outerGroupRef.current.getWorldPosition(pos);
      setKioskWorldPosition(pos);
    }
  }, [finalPosition, setKioskWorldPosition]);

  // 머티리얼 설정 (1회)
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      mesh.material = (mesh.material as THREE.Material).clone();

      const mat = mesh.material as THREE.MeshStandardMaterial;

      if (mesh.name === 'kiosk_unit_frame') {
        mat.roughness = 0.15;
        mat.metalness = 0.64;
      } else if (mesh.name === 'pay_interface_screen') {
        mat.color.set('#0a1428');
        mat.emissive = new THREE.Color('#00d4ff');
        mat.emissiveIntensity = 0.6;
        mat.metalness = 0;
        mat.roughness = 0.3;
      }
      mat.needsUpdate = true;
    });
  }, [cloned]);

  // zone 진입 시 화면 발광 강화
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || mesh.name !== 'pay_interface_screen' || !mesh.material) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = isInZone ? 1.0 : 0.6;
      mat.needsUpdate = true;
    });
  }, [cloned, isInZone]);

  // Outline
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

  return (
    <group ref={outerGroupRef} position={finalPosition} rotation={finalRotation}>
      <Center bottom>
        <primitive object={cloned} scale={dev.scale} />
      </Center>

      <group visible={isInZone}>
        <KioskLabel active={isInZone} showPressE={isInZone} />
      </group>
    </group>
  );
}
