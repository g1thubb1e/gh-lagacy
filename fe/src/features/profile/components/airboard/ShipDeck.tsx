import { useMemo } from 'react';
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
import { createHoverDeckTexture } from '../../utils/textureUtils';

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
      <meshStandardMaterial
        color={DECK_COLOR}
        roughness={0.6} // 수치를 낮춰 표면을 매끄럽게 (빛 반사율 상승)
        metalness={0.4} // 장난감 같은 세련된 반사를 위해 약간만 부여
      />
    </RoundedBox>
  );
}
