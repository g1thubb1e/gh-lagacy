import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { Line2, LineMaterial } from 'three-stdlib';
import { R3F_FONTS } from '../../../../constants/font';
import { useDevControls } from '../../../../hooks/useDevControls';

interface RepoListLabelProps {
  position: [number, number, number];
  labelName?: string;
  active: boolean;
  showPressE?: boolean;
}

const LABEL_PREFIX = 'GITHUB:';
const LINE_LENGTH = 3;
const LINE_DRAW_SPEED = 6;
const TYPING_SPEED = 70;

const PREFIX_CHAR_WIDTH = 0.072;
const NAME_CHAR_WIDTH = 0.13;

const CYAN = '#00ffff';

export default function RepoListLabel({ position, labelName, active, showPressE }: RepoListLabelProps) {
  const dev = useDevControls('RepoListLabel', {
    p2OffsetY: { value: 0.9, min: 0, max: 3, step: 0.05 },
    p2OffsetZ: { value: -0.4, min: -2, max: 0, step: 0.05 },
    p3ExtendZ: { value: -0.4, min: -2, max: 0, step: 0.05 },
    prefixFontSize: { value: 0.12, min: 0.05, max: 0.3, step: 0.01 },
    nameFontSize: { value: 0.2, min: 0.1, max: 0.5, step: 0.01 },
  });

  const lineRef = useRef<Line2>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const prefixTextRef = useRef<any>(null);
  const nameTextRef = useRef<any>(null);

  const lineDoneRef = useRef(false);
  const showStartedAtRef = useRef<number | null>(null);
  const showElementsRef = useRef(false);
  const dotShownRef = useRef(false);
  const prevActiveRef = useRef(false);

  const PRESS_E_BOX_SIZE = 0.28;
  const PRESS_E_FONT_SIZE = 0.22;
  const PRESS_E_KEY_FONT = 0.2;

  const { p1, p2, p3 } = useMemo(() => {
    const _p1: [number, number, number] = [...position];
    const _p2: [number, number, number] = [
      position[0] + 0.1,
      position[1] + dev.p2OffsetY,
      position[2] + dev.p2OffsetZ,
    ];
    const _p3: [number, number, number] = [_p2[0], _p2[1], _p2[2] + dev.p3ExtendZ];
    return { p1: _p1, p2: _p2, p3: _p3 };
  }, [position, dev.p2OffsetY, dev.p2OffsetZ, dev.p3ExtendZ]);

  const fullName = labelName || '내 레포 목록';

  useEffect(() => {
    if (lineRef.current) {
      (lineRef.current.material as LineMaterial).dashOffset = LINE_LENGTH;
    }
    if (prefixTextRef.current) {
      prefixTextRef.current.clipRect = [0, -1, 0, 1];
      prefixTextRef.current.visible = false;
      prefixTextRef.current.sync?.();
    }
    if (nameTextRef.current) {
      nameTextRef.current.clipRect = [0, -1, 0, 1];
      nameTextRef.current.visible = false;
      nameTextRef.current.sync?.();
    }
  }, []);

  useFrame((state, delta) => {
    if (active !== prevActiveRef.current) {
      prevActiveRef.current = active;

      if (active) {
        lineDoneRef.current = false;
        showStartedAtRef.current = null;
        showElementsRef.current = false;
        dotShownRef.current = false;

        if (lineRef.current) {
          (lineRef.current.material as LineMaterial).dashOffset = LINE_LENGTH;
        }
        if (dotRef.current) {
          dotRef.current.scale.set(0, 0, 0);
        }
        if (prefixTextRef.current) {
          prefixTextRef.current.clipRect = [0, -1, 0, 1];
          prefixTextRef.current.visible = false;
          prefixTextRef.current.sync?.();
        }
        if (nameTextRef.current) {
          nameTextRef.current.clipRect = [0, -1, 0, 1];
          nameTextRef.current.visible = false;
          nameTextRef.current.sync?.();
        }
      }
    }

    if (!active) return;

    const line = lineRef.current;
    if (!line) return;

    const mat = line.material as LineMaterial;

    if (!lineDoneRef.current) {
      mat.dashOffset = Math.max(0, mat.dashOffset - delta * LINE_DRAW_SPEED);

      if (mat.dashOffset <= 1.8 && !showElementsRef.current) {
        showElementsRef.current = true;
        showStartedAtRef.current = state.clock.elapsedTime;
        if (prefixTextRef.current) prefixTextRef.current.visible = true;
        if (nameTextRef.current) nameTextRef.current.visible = true;
      }

      if (showElementsRef.current && !dotShownRef.current && dotRef.current) {
        dotRef.current.scale.set(1, 1, 1);
        dotShownRef.current = true;
      }

      if (mat.dashOffset === 0) {
        lineDoneRef.current = true;
      }
    }

    if (showElementsRef.current && showStartedAtRef.current !== null) {
      const elapsed = state.clock.elapsedTime - showStartedAtRef.current;
      const charsTotal = elapsed * TYPING_SPEED;

      const prefixChars = Math.min(LABEL_PREFIX.length, charsTotal);
      if (prefixTextRef.current) {
        prefixTextRef.current.clipRect = [0, -1, prefixChars * PREFIX_CHAR_WIDTH, 1];
        prefixTextRef.current.sync?.();
      }

      const nameChars = Math.min(fullName.length, Math.max(0, charsTotal - LABEL_PREFIX.length));
      if (nameTextRef.current) {
        nameTextRef.current.clipRect = [0, -1, nameChars * NAME_CHAR_WIDTH, 1];
        nameTextRef.current.sync?.();
      }
    }
  });

  return (
    <>
      <Line
        ref={lineRef}
        points={[p1, p2, p3]}
        color={CYAN}
        lineWidth={1.5}
        transparent
        opacity={0.8}
        dashed
        dashSize={LINE_LENGTH}
        gapSize={LINE_LENGTH}
      />

      <group position={p3} rotation={[0, Math.PI / 2, 0]}>
        <mesh ref={dotRef} scale={[0, 0, 0]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color={CYAN} side={THREE.DoubleSide} />
        </mesh>

        <Text
          ref={prefixTextRef}
          font={R3F_FONTS.pixelKrSmall}
          position={[0.15, 0, 0]}
          fontSize={dev.prefixFontSize}
          color={CYAN}
          anchorX="left"
          anchorY="bottom"
          fillOpacity={0.8}
        >
          {LABEL_PREFIX}
        </Text>
        <Text
          ref={nameTextRef}
          font={R3F_FONTS.pixelKrSmall}
          position={[0.15, 0, 0]}
          fontSize={dev.nameFontSize}
          color={CYAN}
          anchorX="left"
          anchorY="top"
          letterSpacing={0.05}
        >
          {fullName}
          <group position={[0.15, -0.55, 0]} visible={!!showPressE}>
            <Text
              font={R3F_FONTS.pixelKrSmall}
              position={[0, 0, 0]}
              fontSize={PRESS_E_FONT_SIZE}
              color={CYAN}
              anchorX="left"
              anchorY="middle"
            >
              {'>'} press
            </Text>

            <group position={[1, 0, 0]}>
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
        </Text>
      </group>
    </>
  );
}
