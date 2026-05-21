import { useDevControls } from '../../../../hooks/useDevControls';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import CloseupController from '../star/CloseupController';

export default function KioskCloseupController() {
  const mode = useKioskInteractionStore((s) => s.mode);
  const kioskPos = useKioskInteractionStore((s) => s.kioskWorldPosition);
  const setCloseupReady = useKioskInteractionStore((s) => s.setCloseupReady);

  // LEVA_TEMP — 키오스크 화면이 정면으로 보이도록 조정
  const dev = useDevControls('Kiosk Closeup', {
    camX: { value: 0, min: -30, max: 30, step: 0.01 },
    camY: { value: 1.0, min: -30, max: 30, step: 0.01 },
    camZ: { value: 0.8, min: -30, max: 30, step: 0.01 },
    lookX: { value: 0.01, min: -30, max: 50, step: 0.01 },
    lookY: { value: -0.2, min: -30, max: 30, step: 0.01 },
    lookZ: { value: 0, min: -30, max: 30, step: 0.01 },
  });

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={kioskPos}
      cameraOffset={[dev.camX, dev.camY, dev.camZ]}
      lookAtOffset={[dev.lookX, dev.lookY, dev.lookZ]}
      onReady={setCloseupReady}
    />
  );
}
