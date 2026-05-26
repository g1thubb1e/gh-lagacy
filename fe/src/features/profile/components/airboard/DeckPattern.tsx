import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import {
  DECK_TOP_Y,
  DECK_PATTERN_OFFSET_Y,
  DECK_PATTERN_W,
  DECK_PATTERN_D,
  DECK_PATTERN_TEXTURE_URL,
} from './constants';

const PATTERN_ROUGHNESS = 0.6;
const PATTERN_METALNESS = 0.4;

const geometry = new THREE.PlaneGeometry(DECK_PATTERN_W, DECK_PATTERN_D);

export default function DeckPattern() {
  const texture = useTexture(DECK_PATTERN_TEXTURE_URL);

  useMemo(() => {
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.anisotropy = 1;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture]);

  return (
    <mesh
      geometry={geometry}
      position={[0, DECK_TOP_Y + DECK_PATTERN_OFFSET_Y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    >
      <meshStandardMaterial
        map={texture}
        color="#ffffff"
        transparent
        roughness={PATTERN_ROUGHNESS}
        metalness={PATTERN_METALNESS}
      />
    </mesh>
  );
}
