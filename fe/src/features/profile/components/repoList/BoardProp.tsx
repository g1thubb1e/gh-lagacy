import { useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const BOARD_POS: [number, number, number] = [0.05, -1.29, 0.10];
const BOARD_ROT: [number, number, number] = [0.00, -1.09, 0.00];
const BOARD_SCALE = 0.67;

export default function BoardProp() {
  const group = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/profile/boardProp.glb');

  return (
    <group
      ref={group}
      position={BOARD_POS}
      rotation={BOARD_ROT}
      scale={BOARD_SCALE}
      dispose={null}
    >
      <primitive object={scene} />
    </group>
  );
}

useGLTF.preload('/models/profile/boardProp.glb');
