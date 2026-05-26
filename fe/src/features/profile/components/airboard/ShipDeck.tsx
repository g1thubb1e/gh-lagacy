import { RoundedBox } from '@react-three/drei';
import {
  DECK_W,
  DECK_H,
  DECK_D,
  DECK_RADIUS,
  DECK_SMOOTHNESS,
  DECK_CENTER_Y,
  DECK_COLOR,
  DECK_SIDE_COLOR,
} from './constants';

const DECK_ROUGHNESS = 0.6;
const DECK_METALNESS = 0.4;

interface ShipDeckProps {
  receiveShadow?: boolean;
}

export default function ShipDeck({ receiveShadow = true }: ShipDeckProps) {
  return (
    <RoundedBox
      args={[DECK_W, DECK_H, DECK_D]}
      radius={DECK_RADIUS}
      smoothness={DECK_SMOOTHNESS}
      position={[0, DECK_CENTER_Y, 0]}
      receiveShadow={receiveShadow}
    >
      {/* 0: 우측면 */}
      <meshStandardMaterial attach="material-0" color={DECK_SIDE_COLOR} roughness={DECK_ROUGHNESS} metalness={DECK_METALNESS} />
      {/* 1: 좌측면 */}
      <meshStandardMaterial attach="material-1" color={DECK_SIDE_COLOR} roughness={DECK_ROUGHNESS} metalness={DECK_METALNESS} />
      {/* 2: 상단면 */}
      <meshStandardMaterial attach="material-2" color={DECK_COLOR} roughness={DECK_ROUGHNESS} metalness={DECK_METALNESS} />
      {/* 3: 하단면 */}
      <meshStandardMaterial attach="material-3" color={DECK_SIDE_COLOR} roughness={DECK_ROUGHNESS} metalness={DECK_METALNESS} />
      {/* 4: 정면 */}
      <meshStandardMaterial attach="material-4" color={DECK_SIDE_COLOR} roughness={DECK_ROUGHNESS} metalness={DECK_METALNESS} />
      {/* 5: 후면 */}
      <meshStandardMaterial attach="material-5" color={DECK_SIDE_COLOR} roughness={DECK_ROUGHNESS} metalness={DECK_METALNESS} />
    </RoundedBox>
  );
}
