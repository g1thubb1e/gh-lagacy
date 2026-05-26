import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import CloseupController from '../star/CloseupController';

const KIOSK_CAM_OFFSET: [number, number, number] = [0, 1.0, 0.8];
const KIOSK_LOOK_OFFSET: [number, number, number] = [0.01, -0.2, 0];

export default function KioskCloseupController() {
  const mode = useKioskInteractionStore((s) => s.mode);
  const kioskPos = useKioskInteractionStore((s) => s.kioskWorldPosition);
  const setCloseupReady = useKioskInteractionStore((s) => s.setCloseupReady);

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={kioskPos}
      cameraOffset={KIOSK_CAM_OFFSET}
      lookAtOffset={KIOSK_LOOK_OFFSET}
      onReady={setCloseupReady}
    />
  );
}
