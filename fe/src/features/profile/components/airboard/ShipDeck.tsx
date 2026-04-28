import { RoundedBox } from '@react-three/drei';
import {
  DECK_W,
  DECK_H,
  DECK_D,
  DECK_RADIUS,
  DECK_SMOOTHNESS,
  DECK_CENTER_Y,
  DECK_COLOR,
} from '../../constants/constants';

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
      <meshStandardMaterial color={DECK_COLOR} roughness={0.45} metalness={0.6} />
    </RoundedBox>
  );
}
