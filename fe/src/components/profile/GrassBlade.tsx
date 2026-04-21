// src/components/profile/GrassBlade.tsx
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { GRASS_COLORS } from '../../constants';

interface GrassBladeProps {
  level: number;
  position: [number, number, number];
}

export default function GrassBlade({ level, position }: GrassBladeProps) {
  const { scene } = useGLTF('/grass_plant.glb');

  const cloned = useMemo(() => {
    const copy = SkeletonUtils.clone(scene);
    copy.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.material = (mesh.material as THREE.MeshStandardMaterial).clone();
        (mesh.material as THREE.MeshStandardMaterial).map = null;
        (mesh.material as THREE.MeshStandardMaterial).color.set(GRASS_COLORS[level - 1] ?? GRASS_COLORS[0]);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
    return copy;
  }, [scene, level]);

  return <primitive object={cloned} position={position} scale={0.15} />;
}

useGLTF.preload('/grass_plant.glb');
