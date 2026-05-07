import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { Line2, LineMaterial } from 'three-stdlib';
import { R3F_FONTS } from '../../../../constants/font';

// 인터페이스에 추가
interface StarLabelProps {
  starPosition: [number, number, number];
  repoName?: string;
  active: boolean;
  showPressE?: boolean; // ✅ 추가
}

const LABEL_PREFIX = 'STAR NAME:';
const LINE_LENGTH = 3;
const LINE_DRAW_SPEED = 6;
const TYPING_SPEED = 70; // 빠르게

const PREFIX_CHAR_WIDTH = 0.072;
const NAME_CHAR_WIDTH = 0.13;

export default function StarLabel({ starPosition, repoName, active, showPressE }: StarLabelProps) {
  const lineRef = useRef<Line2>(null);
  const dotRef = useRef<THREE.Mesh>(null);
  const prefixTextRef = useRef<any>(null);
  const nameTextRef = useRef<any>(null);

  const lineDoneRef = useRef(false);
  const showStartedAtRef = useRef<number | null>(null);
  const showElementsRef = useRef(false);
  const dotShownRef = useRef(false);
  const prevActiveRef = useRef(false);
  const PRESS_E_BOX_SIZE = 0.28; // E 네모 박스 크기
  const PRESS_E_FONT_SIZE = 0.22; // "press" 텍스트 크기
  const PRESS_E_KEY_FONT = 0.2; // E 글자 크기
  const { p1, p2, p3 } = useMemo(() => {
    const _p1: [number, number, number] = [...starPosition];
    const _p2: [number, number, number] = [starPosition[0] + 0.1, starPosition[1] + 0.9, starPosition[2] - 0.4];
    const _p3: [number, number, number] = [_p2[0], _p2[1], _p2[2] - 0.4];
    return { p1: _p1, p2: _p2, p3: _p3 };
  }, [starPosition]);

  const fullName = repoName || 'ANALYZING';

  // 초기 1회 세팅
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

  // active 변화 감지 → 리셋
  useFrame((state, delta) => {
    // active 변경 감지
    if (active !== prevActiveRef.current) {
      prevActiveRef.current = active;

      if (active) {
        // 진입: 모든 상태 초기화 (애니메이션 처음부터)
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
      // 이탈 시엔 부모 group의 visible=false로 어차피 안 보이므로 추가 처리 불필요
    }

    // active=false면 애니메이션 진행 안 함
    if (!active) return;

    const line = lineRef.current;
    if (!line) return;

    const mat = line.material as LineMaterial;

    // 선 그리기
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

    // 타이핑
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
          ref={prefixTextRef}
          font={R3F_FONTS.pixelKrSmall}
          position={[0.15, 0, 0]}
          fontSize={0.12}
          color="#fbfb5b"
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
          fontSize={0.2}
          color="#fbfb5b"
          anchorX="left"
          anchorY="top"
          letterSpacing={0.05}
        >
          {fullName}
          {/* Press E 힌트 */}
          {showPressE && (
            <group position={[0.15, -0.55, 0]}>
              {/* press 텍스트 (왼쪽) */}
              <Text
                font={R3F_FONTS.pixelKrSmall}
                position={[0, 0, 0]}
                fontSize={PRESS_E_FONT_SIZE}
                color="#fbfb5b"
                anchorX="left"
                anchorY="middle"
              >
                {'>'} press
              </Text>

              {/* E 네모 박스 (오른쪽) */}
              <group position={[1, 0, 0]}>
                {/* press 텍스트 너비만큼 띄움 ↑ */}
                <lineSegments>
                  <edgesGeometry args={[new THREE.PlaneGeometry(PRESS_E_BOX_SIZE, PRESS_E_BOX_SIZE)]} />
                  <lineBasicMaterial color="#fbfb5b" toneMapped={false} />
                </lineSegments>

                <Text
                  font={R3F_FONTS.pixelKrSmall}
                  position={[0, 0, 0.01]}
                  fontSize={PRESS_E_KEY_FONT}
                  color="#fbfb5b"
                  anchorX="center"
                  anchorY="middle"
                >
                  E
                </Text>
              </group>
            </group>
          )}
        </Text>
      </group>
    </>
  );
}
