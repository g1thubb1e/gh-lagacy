// src/features/profile/components/observe-desk/TelescopeLabel.tsx
import { Text, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { R3F_FONTS } from '../../../../constants/font';

interface TelescopeLabelProps {
  /** 라벨 표시 위치 (망원경 위쪽) */
  position?: [number, number, number];
  /** Press E 박스 표시 여부 */
  showPressE?: boolean;
  /** 라벨 텍스트 */
  label?: string;
}

const PRESS_E_BOX_SIZE = 0.22;
const PRESS_E_FONT = 0.16;

/**
 * 망원경 위에 떠 있는 인터랙션 힌트 라벨.
 * Billboard로 항상 카메라를 향하게 처리합니다.
 *
 * StarLabel의 복잡한 타이핑/라인 드로잉은 제외 — 망원경은 진입점이므로
 * 정보성보다 명확한 콜투액션이 적절합니다.
 */
export default function TelescopeLabel({
  position = [0, 1.6, 0],
  showPressE = false,
  label = '우주로 탐사',
}: TelescopeLabelProps) {
  return (
    <Billboard position={position} follow={true}>
      <group visible={showPressE}>
        {/* 안내 텍스트 */}
        <Text
          font={R3F_FONTS.pixelKrSmall}
          position={[0, 0.25, 0]}
          fontSize={0.18}
          color="#a8e6ff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.01}
          outlineColor="#001a33"
        >
          {label}
        </Text>

        {/* > press [E] */}
        <group position={[0, -0.05, 0]}>
          <Text
            font={R3F_FONTS.pixelKrSmall}
            position={[-0.25, 0, 0]}
            fontSize={PRESS_E_FONT}
            color="#fbfb5b"
            anchorX="right"
            anchorY="middle"
          >
            {'> press'}
          </Text>

          <group position={[0.05, 0, 0]}>
            <lineSegments>
              <edgesGeometry args={[new THREE.PlaneGeometry(PRESS_E_BOX_SIZE, PRESS_E_BOX_SIZE)]} />
              <lineBasicMaterial color="#fbfb5b" toneMapped={false} />
            </lineSegments>
            <Text
              font={R3F_FONTS.pixelKrSmall}
              position={[0, 0, 0.01]}
              fontSize={PRESS_E_FONT}
              color="#fbfb5b"
              anchorX="center"
              anchorY="middle"
            >
              E
            </Text>
          </group>
        </group>
      </group>
    </Billboard>
  );
}
