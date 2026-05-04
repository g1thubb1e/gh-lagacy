import { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { Line2, LineMaterial } from 'three-stdlib';
import { R3F_FONTS } from '../../../../constants/font';

interface StarLabelProps {
  starPosition: [number, number, number];
  repoName?: string;
}

const LABEL_PREFIX = 'STAR NAME:';
const LINE_LENGTH = 3;
const LINE_DRAW_SPEED = 4; // 단위/초
const TYPING_INTERVAL_MS = 40;

export default function StarLabel({ starPosition, repoName }: StarLabelProps) {
  const lineRef = useRef<Line2>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const lineDoneRef = useRef(false); // 매 프레임 setState 방지용

  const [showElements, setShowElements] = useState(false);
  const [charIndex, setCharIndex] = useState(0);

  // 좌표 계산은 props가 안 바뀌면 재계산 불필요
  const { p1, p2, p3 } = useMemo(() => {
    const _p1: [number, number, number] = [...starPosition];
    const _p2: [number, number, number] = [starPosition[0] + 0.1, starPosition[1] + 1.1, starPosition[2] - 0.5];
    const _p3: [number, number, number] = [_p2[0], _p2[1], _p2[2] - 0.7];
    return { p1: _p1, p2: _p2, p3: _p3 };
  }, [starPosition]);

  const fullName = repoName || 'ANALYZING';
  const totalChars = LABEL_PREFIX.length + fullName.length;

  // 초기에 선 숨기기
  useEffect(() => {
    if (lineRef.current) {
      (lineRef.current.material as LineMaterial).dashOffset = LINE_LENGTH;
    }
  }, []);

  useFrame((_, delta) => {
    const line = lineRef.current;
    if (!line || lineDoneRef.current) return;

    const mat = line.material as LineMaterial;

    // 1. 선은 계속 그립니다
    mat.dashOffset = Math.max(0, mat.dashOffset - delta * LINE_DRAW_SPEED);

    // 2. 💡 변경점: 선이 '0.5' 정도 남았을 때 미리 동그라미/텍스트 애니메이션 시작
    // 숫자를 1.0, 1.5 등으로 키울수록 더 일찍 나타납니다.
    if (mat.dashOffset <= 1.0 && !showElements) {
      setShowElements(true);
    }

    // 3. 선이 완전히 다 그려졌을 때만 최적화를 위해 루프를 멈춥니다
    if (mat.dashOffset === 0) {
      lineDoneRef.current = true;
    }
  });

  // 점 스케일 인터폴레이션은 별도 useFrame로 분리해도 되지만, 단일 useFrame이 가벼움
  useFrame(() => {
    if (showElements && dotRef.current) {
      dotRef.current.scale.set(1, 1, 1);
    }
  });

  // 타이핑 애니메이션
  useEffect(() => {
    if (!showElements) return;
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
  }, [showElements, totalChars]);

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

        {showElements && (
          <>
            <Text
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
          </>
        )}
      </group>
    </>
  );
}
