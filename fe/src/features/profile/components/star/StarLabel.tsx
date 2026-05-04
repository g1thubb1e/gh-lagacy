import { useRef, useState, useEffect, useMemo, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { Line2, LineMaterial } from 'three-stdlib';
import { R3F_FONTS } from '../../../../constants/font';

interface StarLabelProps {
  starPosition: [number, number, number];
  repoName?: string;
  active: boolean;
}

const LABEL_PREFIX = 'STAR NAME:';
const LINE_LENGTH = 3;
const LINE_DRAW_SPEED = 4;
const TYPING_INTERVAL_MS = 40;

export default function StarLabel({ starPosition, repoName, active }: StarLabelProps) {
  const lineRef = useRef<Line2>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const lineDoneRef = useRef(false);

  const [showElements, setShowElements] = useState(false);
  const [charIndex, setCharIndex] = useState(0);

  const { p1, p2, p3 } = useMemo(() => {
    const _p1: [number, number, number] = [...starPosition];
    const _p2: [number, number, number] = [starPosition[0] + 0.1, starPosition[1] + 1.1, starPosition[2] - 0.5];
    const _p3: [number, number, number] = [_p2[0], _p2[1], _p2[2] - 0.7];
    return { p1: _p1, p2: _p2, p3: _p3 };
  }, [starPosition]);

  const fullName = repoName || 'ANALYZING';
  const totalChars = LABEL_PREFIX.length + fullName.length;

  useLayoutEffect(() => {
    if (!active) return;
    if (lineRef.current) {
      (lineRef.current.material as LineMaterial).dashOffset = LINE_LENGTH;
    }
    if (dotRef.current) {
      dotRef.current.scale.set(0, 0, 0);
    }
    lineDoneRef.current = false;
    setShowElements(false);
    setCharIndex(0);
  }, [active]);

  useLayoutEffect(() => {
    if (lineRef.current) {
      (lineRef.current.material as LineMaterial).dashOffset = LINE_LENGTH;
    }
  }, []);

  useFrame((_, delta) => {
    if (!active) return;
    const line = lineRef.current;
    if (!line || lineDoneRef.current) return;

    const mat = line.material as LineMaterial;

    mat.dashOffset = Math.max(0, mat.dashOffset - delta * LINE_DRAW_SPEED);

    if (mat.dashOffset <= 1.0 && !showElements) {
      setShowElements(true);
    }

    if (mat.dashOffset === 0) {
      lineDoneRef.current = true;
    }
  });

  useFrame(() => {
    if (active && showElements && dotRef.current) {
      dotRef.current.scale.set(1, 1, 1);
    }
  });

  useEffect(() => {
    if (!active || !showElements) return;
    const interval = setInterval(() => {
      setCharIndex((prev) => {
        if (prev >= totalChars) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, TYPING_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [active, showElements, totalChars]);

  const displayedLabel = LABEL_PREFIX.slice(0, charIndex);
  const displayedName = fullName.slice(0, Math.max(0, charIndex - LABEL_PREFIX.length));

  return (
    <>
      <Line
        ref={lineRef}
        points={[p1, p2, p3]}
        color="#fbfb5b"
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
          <meshBasicMaterial color="#fbfb5b" side={THREE.DoubleSide} />
        </mesh>

        <Text
          visible={showElements}
          font={R3F_FONTS.pixelKrSmall}
          position={[0.15, 0.05, 0]}
          fontSize={0.12}
          color="#fbfb5b"
          anchorX="left"
          anchorY="bottom"
          fillOpacity={0.8}
        >
          {displayedLabel}
        </Text>
        <Text
          visible={showElements}
          font={R3F_FONTS.pixelKrSmall}
          position={[0.15, -0.05, 0]}
          fontSize={0.2}
          color="#fbfb5b"
          anchorX="left"
          anchorY="top"
          letterSpacing={0.05}
        >
          {displayedName}
        </Text>
      </group>
    </>
  );
}
