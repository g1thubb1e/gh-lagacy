import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { useMemo } from 'react';
import { useDevControls } from '../../../../hooks/useDevControls';
import {
  DECK_TOP_Y,
  DECK_PATTERN_OFFSET_Y,
  DECK_PATTERN_W,
  DECK_PATTERN_D,
  DECK_PATTERN_TEXTURE_URL,
} from '../../constants/constants';

const geometry = new THREE.PlaneGeometry(DECK_PATTERN_W, DECK_PATTERN_D);

export default function DeckPattern() {
  const texture = useTexture(DECK_PATTERN_TEXTURE_URL);

  const { patternColor, patternRoughness, patternMetalness, useColorTint } = useDevControls('DeckPattern', {
    useColorTint: { value: false },
    patternColor: { value: '#ffffff' },
    patternRoughness: { value: 0.6, min: 0, max: 1, step: 0.01 },
    patternMetalness: { value: 0.4, min: 0, max: 1, step: 0.01 },
  });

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
        color={useColorTint ? patternColor : '#ffffff'}
        transparent
        roughness={patternRoughness}
        metalness={patternMetalness}
      />
    </mesh>
  );
}
