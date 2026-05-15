import { useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useDevControls } from '../../../../hooks/useDevControls';
import * as THREE from 'three';

export default function BoardProp() {
  const group = useRef<THREE.Group>(null);
  const { scene } = useGLTF('/models/profile/boardProp.glb');

  const dev = useDevControls('BoardProp', {
    posX: { value: 0.05, min: -10, max: 10, step: 0.01 },
    posY: { value: -1.29, min: -5, max: 5, step: 0.01 },
    posZ: { value: 0.10, min: -10, max: 10, step: 0.01 },
    rotX: { value: 0.00, min: -Math.PI, max: Math.PI, step: 0.01 },
    rotY: { value: -1.09, min: -Math.PI, max: Math.PI, step: 0.01 },
    rotZ: { value: 0.00, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: 0.67, min: 0.01, max: 10, step: 0.01 },
  });

  return (
    <group
      ref={group}
      position={[dev.posX, dev.posY, dev.posZ]}
      rotation={[dev.rotX, dev.rotY, dev.rotZ]}
      scale={dev.scale}
      dispose={null}
    >
      <primitive object={scene} />
    </group>
  );
}

useGLTF.preload('/models/profile/boardProp.glb');
