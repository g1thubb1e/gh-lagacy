import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { R3F_FONTS } from '../../../../constants/font';

interface KioskLabelProps {
  position?: [number, number, number];
  active: boolean;
  showPressE?: boolean;
}

const LABEL_ROT: [number, number, number] = [0, -1.59, 0];
const PRESS_E_OFFSET: [number, number, number] = [0.50, -1.95, 0.20];
const PRESS_E_BOX_SIZE = 0.28;
const PRESS_E_FONT_SIZE = 0.22;
const PRESS_E_KEY_FONT = 0.2;

export default function KioskLabel({ position = [0, 1.8, 0], showPressE }: KioskLabelProps) {
  const typingProgress = useRef(0);
  const textRef = useRef<any>(null);
  const boxGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!showPressE) {
      typingProgress.current = 0;
      if (textRef.current) {
        textRef.current.clipRect = [0, -1, 0, 1];
        textRef.current.sync?.();
      }
      if (boxGroupRef.current) {
        boxGroupRef.current.scale.setScalar(0);
      }
    }
  }, [showPressE]);

  useFrame((_, delta) => {
    if (!showPressE) return;

    if (typingProgress.current < 1) {
      typingProgress.current = Math.min(typingProgress.current + delta * 3, 1);

      if (textRef.current) {
        const textProgress = Math.min(typingProgress.current / 0.7, 1);
        textRef.current.clipRect = [0, -1, textProgress * 1.5, 1];
        textRef.current.sync?.();
      }

      if (boxGroupRef.current) {
        boxGroupRef.current.scale.setScalar(typingProgress.current >= 0.6 ? 1 : 0);
      }
    }
  });

  return (
    <group position={position} rotation={LABEL_ROT}>
      <group position={PRESS_E_OFFSET} visible={!!showPressE}>
        <Text
          ref={textRef}
          font={R3F_FONTS.pixelKrSmall}
          position={[0, 0, 0]}
          fontSize={PRESS_E_FONT_SIZE}
          color="#00d4ff"
          anchorX="left"
          anchorY="middle"
        >
          {'>'} press
        </Text>

        <group ref={boxGroupRef} position={[1, 0, 0]} scale={0}>
          <lineSegments>
            <edgesGeometry args={[new THREE.PlaneGeometry(PRESS_E_BOX_SIZE, PRESS_E_BOX_SIZE)]} />
            <lineBasicMaterial color="#00d4ff" toneMapped={false} />
          </lineSegments>

          <Text
            font={R3F_FONTS.pixelKrSmall}
            position={[0, 0, 0.01]}
            fontSize={PRESS_E_KEY_FONT}
            color="#00d4ff"
            anchorX="center"
            anchorY="middle"
          >
            E
          </Text>
        </group>
      </group>
    </group>
  );
}
