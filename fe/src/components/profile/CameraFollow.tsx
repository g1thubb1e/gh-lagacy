// src/components/profile/CameraFollow.tsx
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

interface CameraFollowProps {
  targetRef: React.RefObject<THREE.Group | null>;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
}

const OFFSET = new THREE.Vector3(15, 15, 15);
const tempWorldPos = new THREE.Vector3();
const tempCamTarget = new THREE.Vector3();

export default function CameraFollow({ targetRef, orbitRef }: CameraFollowProps) {
  const { camera } = useThree();

  useFrame(() => {
    if (!targetRef.current) return;

    targetRef.current.getWorldPosition(tempWorldPos);
    camera.position.lerp(tempCamTarget.copy(tempWorldPos).add(OFFSET), 0.08);

    if (orbitRef?.current) {
      orbitRef.current.target.lerp(tempWorldPos, 0.08);
      orbitRef.current.update();
    }
  });

  return null;
}
