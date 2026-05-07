// src/features/profile/components/star/HitboxZone.tsx
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface HitboxZoneProps {
  position: [number, number, number];
  size?: [number, number, number];
  characterRef: React.RefObject<THREE.Object3D | null>;
  onEnter: () => void;
  onExit: () => void;
  debug?: boolean; // LEVA_TEMP — 영역 시각화
}

export default function HitboxZone({
  position,
  size = [3, 2, 3],
  characterRef,
  onEnter,
  onExit,
  debug = false,
}: HitboxZoneProps) {
  const isInsideRef = useRef(false);
  const boxRef = useRef<THREE.Mesh>(null);

  // useFrame 안에서 매번 new 하지 않도록 재사용
  const tmpBox = useRef(new THREE.Box3()).current;
  const tmpVec = useRef(new THREE.Vector3()).current;

  useFrame(() => {
    if (!characterRef.current || !boxRef.current) return;

    tmpBox.setFromObject(boxRef.current);
    characterRef.current.getWorldPosition(tmpVec);

    const inside = tmpBox.containsPoint(tmpVec);

    if (inside && !isInsideRef.current) {
      isInsideRef.current = true;
      onEnter();
    } else if (!inside && isInsideRef.current) {
      isInsideRef.current = false;
      onExit();
    }
  });

  return (
    <mesh ref={boxRef} position={position} visible={debug}>
      <boxGeometry args={size} />
      <meshBasicMaterial color="#ffeb3b" wireframe transparent opacity={0.4} />
    </mesh>
  );
}
