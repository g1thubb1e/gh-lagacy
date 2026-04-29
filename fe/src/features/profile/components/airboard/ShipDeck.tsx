import { RoundedBox } from '@react-three/drei';
import { useDevControls } from '../../../../hooks/useDevControls';
import {
  DECK_W,
  DECK_H,
  DECK_D,
  DECK_RADIUS,
  DECK_SMOOTHNESS,
  DECK_CENTER_Y,
  DECK_COLOR,
  DECK_SIDE_COLOR,
} from '../../constants/constants';

interface ShipDeckProps {
  receiveShadow?: boolean;
}

export default function ShipDeck({ receiveShadow = true }: ShipDeckProps) {
  const { color, sideColor, roughness, metalness } = useDevControls('ShipDeck', {
    color: { value: DECK_COLOR },
    sideColor: { value: DECK_SIDE_COLOR },
    roughness: { value: 0.6, min: 0, max: 1, step: 0.01 },
    metalness: { value: 0.4, min: 0, max: 1, step: 0.01 },
  });

  return (
    <RoundedBox
      args={[DECK_W, DECK_H, DECK_D]}
      radius={DECK_RADIUS}
      smoothness={DECK_SMOOTHNESS}
      position={[0, DECK_CENTER_Y, 0]}
      receiveShadow={receiveShadow}
    >
      {/* 0: 우측면 */}
      <meshStandardMaterial attach="material-0" color={sideColor} roughness={roughness} metalness={metalness} />
      {/* 1: 좌측면 */}
      <meshStandardMaterial attach="material-1" color={sideColor} roughness={roughness} metalness={metalness} />
      {/* 2: 상단면 */}
      <meshStandardMaterial attach="material-2" color={color} roughness={roughness} metalness={metalness} />
      {/* 3: 하단면 */}
      <meshStandardMaterial attach="material-3" color={sideColor} roughness={roughness} metalness={metalness} />
      {/* 4: 정면 */}
      <meshStandardMaterial attach="material-4" color={sideColor} roughness={roughness} metalness={metalness} />
      {/* 5: 후면 */}
      <meshStandardMaterial attach="material-5" color={sideColor} roughness={roughness} metalness={metalness} />
    </RoundedBox>
  );
}
