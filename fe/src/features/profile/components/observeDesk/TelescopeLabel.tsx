// src/features/profile/components/observe-desk/TelescopeLabel.tsx
import { useRef, useMemo, useEffect, useState } from 'react';
import { Text, Billboard, Line, Circle } from '@react-three/drei';
import * as THREE from 'three';
import { R3F_FONTS } from '../../../../constants/font';
import { useDevControls } from '../../../../hooks/useDevControls';
import { NEON_CYAN } from '../../../../constants/colors';

interface TelescopeLabelProps {
  /** 라벨 표시 위치 (망원경 위쪽) */
  position?: [number, number, number];
  /** Press E 박스 표시 여부 (inZone일 때 true) */
  showPressE?: boolean;
  /** 라벨 텍스트 */
  label?: string;
}

const PRESS_E_BOX_SIZE = 2;
const PRESS_E_FONT = 1.45;
const PRESS_E_FULL = '> press';
const TYPING_INTERVAL_MS = 60; // 글자당 타이핑 속도

/**
 * 망원경 위에 떠 있는 인터랙션 힌트 라벨.
 *
 * - idle: "레포 행성 탐사" 라벨 + 망원경까지 점선 연결 (항상 표시)
 * - inZone: 위 + "> press [E]" 타이핑 애니메이션
 *
 * Billboard로 항상 카메라를 향하게 처리합니다.
 */
export default function TelescopeLabel({
  position = [1.1, 10.3, 6.0],
  showPressE = false,
  label = '레포 행성 탐사',
}: TelescopeLabelProps) {
  const dev = useDevControls('TelescopeLabel', {
    posX: { value: position[0], min: -5, max: 5, step: 0.1 },
    posY: { value: position[1], min: 0, max: 20, step: 0.1 },
    posZ: { value: position[2], min: -5, max: 10, step: 0.1 },
    boxSize: { value: PRESS_E_BOX_SIZE, min: 0.1, max: 2, step: 0.05 },
    fontSize: { value: PRESS_E_FONT, min: 0.1, max: 2, step: 0.05 },
    labelFontSize: { value: 1.8, min: 0.1, max: 10, step: 0.02 },
    /** 점선 라인의 시작점(라벨 아래) y 오프셋 */
    lineStartY: { value: 1.8, min: -5, max: 10, step: 0.1 },
    /** 점선 라인의 끝점(망원경 방향) y 오프셋 — 라벨의 로컬 좌표 기준 */
    lineEndY: { value: -1.5, min: -20, max: 0, step: 0.1 },
  });

  // ───────────────────────── 타이핑 애니메이션 ─────────────────────────
  // showPressE가 true가 되는 순간부터 PRESS_E_FULL 글자를 하나씩 노출
  // E 박스는 타이핑이 모두 끝난 뒤 (또는 마지막 글자 직후) 페이드인
  const [typedText, setTypedText] = useState('');
  const [showBox, setShowBox] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    // 타이머 클린업 헬퍼
    const clearAll = () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };

    if (!showPressE) {
      clearAll();
      setTypedText('');
      setShowBox(false);
      return;
    }

    // 진입할 때마다 처음부터 타이핑
    setTypedText('');
    setShowBox(false);

    for (let i = 1; i <= PRESS_E_FULL.length; i++) {
      const id = window.setTimeout(() => {
        setTypedText(PRESS_E_FULL.slice(0, i));
      }, i * TYPING_INTERVAL_MS);
      timersRef.current.push(id);
    }
    const boxId = window.setTimeout(() => setShowBox(true), (PRESS_E_FULL.length + 1) * TYPING_INTERVAL_MS);
    timersRef.current.push(boxId);

    return clearAll;
  }, [showPressE]);

  // ───────────────────────── 점선 라인 (라벨 → 망원경) ─────────────────────────
  // Billboard 내부의 로컬 좌표계에서, 라벨 아래쪽에서 시작해 망원경 방향(아래)으로 내려가는 선
  const linePoints = useMemo<[number, number, number][]>(
    () => [
      [0, dev.lineStartY, 0],
      [0, dev.lineEndY, 0],
    ],
    [dev.lineStartY, dev.lineEndY],
  );

  return (
    <Billboard position={[dev.posX, dev.posY, dev.posZ]} follow={true}>
      {/* 실선: 라벨 → 망원경 (항상 표시) */}
      <Line
        points={linePoints}
        color={NEON_CYAN}
        lineWidth={1.5}
        transparent
        opacity={0.6}
        toneMapped={false}
        visible={!showPressE}
      />
      <Circle args={[0.2, 16]} position={[0, dev.lineStartY, 0]} visible={!showPressE}>
        <meshBasicMaterial color={NEON_CYAN} transparent opacity={0.6} toneMapped={false} />
      </Circle>

      {/* 안내 텍스트 — 항상 표시 */}
      <Text
        font={R3F_FONTS.pixelKrSmall}
        position={[0, 2.9, 0]}
        fontSize={dev.labelFontSize}
        color={NEON_CYAN}
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.015}
        outlineColor="#001a33"
      >
        {label}
      </Text>

      {/* > press [E] — inZone일 때만 visible, 타이핑 진행 */}
      <group visible={showPressE} position={[1.3, -0.1, 0]}>
        <Text
          font={R3F_FONTS.pixelKrSmall}
          position={[-5.6, 0.9, 0]}
          fontSize={dev.fontSize}
          color="#ffffff"
          anchorX="left"
          anchorY="middle"
        >
          {typedText}
        </Text>

        <group position={[1, 0.74, 0]} visible={showBox}>
          <lineSegments>
            <edgesGeometry args={[new THREE.PlaneGeometry(dev.boxSize, dev.boxSize)]} />
            <lineBasicMaterial color="#ffffff" toneMapped={false} />
          </lineSegments>
          <Text
            font={R3F_FONTS.pixelKrSmall}
            position={[0, 0, 0.01]}
            fontSize={dev.fontSize}
            color="#ffffff"
            anchorX="center"
            anchorY="middle"
          >
            E
          </Text>
        </group>
      </group>
    </Billboard>
  );
}
