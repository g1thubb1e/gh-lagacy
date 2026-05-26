// src/features/profile/components/common/CollisionBox.tsx
// 선언적 충돌 박스. 마운트 시 store에 등록, 언마운트 시 해제.
// debug=true 시 wireframe으로 영역 시각화.

import { useEffect, useId } from 'react';
import { registerCollider, unregisterCollider } from '../stores/collisionStore';

interface CollisionBoxProps {
  position: [number, number, number];
  size: [number, number, number];
  rotation?: [number, number, number];
  debug?: boolean;
}

export default function CollisionBox({ position, size, rotation, debug = false }: CollisionBoxProps) {
  const id = useId();

  useEffect(() => {
    registerCollider(id, position, size);
    return () => unregisterCollider(id);
  }, [id, position[0], position[1], position[2], size[0], size[1], size[2]]);

  if (!debug) return null;

  return (
    <mesh position={position} rotation={rotation}>
      <boxGeometry args={size} />
      <meshBasicMaterial color="#ff3366" wireframe transparent opacity={0.5} />
    </mesh>
  );
}