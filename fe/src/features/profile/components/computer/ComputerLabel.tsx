import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { R3F_FONTS } from '../../../../constants/font';
import { useDevControls } from '../../../../hooks/useDevControls';

interface ComputerLabelProps {
  position?: [number, number, number];
  active: boolean;
  showPressE?: boolean;
}

const CYAN = '#00ffff';

export default function ComputerLabel({ position = [0, 2.2, 0], showPressE }: ComputerLabelProps) {
  const dev = useDevControls('ComputerLabel', {
    labelRotX: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    labelRotY: { value: -0.05, min: -Math.PI, max: Math.PI, step: 0.01 },
    labelRotZ: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    labelOffsetX: { value: -0.4, min: -2, max: 2, step: 0.05 },
    labelOffsetY: { value: 0.0, min: -2, max: 2, step: 0.05 },
    pressEOffsetX: { value: -0.4, min: -2, max: 2, step: 0.05 },
    pressEOffsetY: { value: -0.3, min: -2, max: 2, step: 0.05 },
  });

  const PRESS_E_BOX_SIZE = 0.28;
  const PRESS_E_FONT_SIZE = 0.22;
  const PRESS_E_KEY_FONT = 0.2;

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

      // 0 ~ 0.7 구간: '> press' 텍스트 타이핑 (클리핑 해제)
      if (textRef.current) {
        const textProgress = Math.min(typingProgress.current / 0.7, 1);
        textRef.current.clipRect = [0, -1, textProgress * 1.5, 1];
        textRef.current.sync?.();
      }

      // 0.6 이후: 'E' 박스 즉시 표시
      if (boxGroupRef.current) {
        boxGroupRef.current.scale.setScalar(typingProgress.current >= 0.6 ? 1 : 0);
      }
    }
  });

  return (
    <group position={position} rotation={[dev.labelRotX, dev.labelRotY, dev.labelRotZ]}>
      {/* Title "컴퓨터" */}
      <group position={[dev.labelOffsetX, dev.labelOffsetY, 0]}>
        <Text
          font={R3F_FONTS.pixelKrSmall}
          fontSize={0.3}
          color={CYAN}
          anchorX="left"
          anchorY="middle"
        >
          컴퓨터
        </Text>
      </group>

      {/* Press E */}
      <group position={[dev.pressEOffsetX, dev.pressEOffsetY, 0]} visible={!!showPressE}>
        <Text
          ref={textRef}
          font={R3F_FONTS.pixelKrSmall}
          position={[0, 0, 0]}
          fontSize={PRESS_E_FONT_SIZE}
          color={CYAN}
          anchorX="left"
          anchorY="middle"
        >
          {'>'} press
        </Text>

        <group ref={boxGroupRef} position={[1, 0, 0]} scale={0}>
          <lineSegments>
            <edgesGeometry args={[new THREE.PlaneGeometry(PRESS_E_BOX_SIZE, PRESS_E_BOX_SIZE)]} />
            <lineBasicMaterial color={CYAN} toneMapped={false} />
          </lineSegments>

          <Text
            font={R3F_FONTS.pixelKrSmall}
            position={[0, 0, 0.01]}
            fontSize={PRESS_E_KEY_FONT}
            color={CYAN}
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
