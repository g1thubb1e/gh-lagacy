// src/features/profile/components/computer/ComputerCloseupController.tsx
import { useDevControls } from '../../../../hooks/useDevControls';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import CloseupController from '../star/CloseupController';

export default function ComputerCloseupController() {
  const mode = useComputerInteractionStore((s) => s.mode);
  const computerPos = useComputerInteractionStore((s) => s.computerWorldPosition);
  const setCloseupReady = useComputerInteractionStore((s) => s.setCloseupReady);

  // Leva 컨트롤을 사용하여 모니터의 방향과 크기에 알맞게 카메라 위치를 피팅할 수 있습니다.
  const dev = useDevControls('ComputerCloseup', {
    camOffsetX: { value: 0.7, min: -10, max: 10, step: 0.1 },
    camOffsetY: { value: 0.0, min: -5, max: 5, step: 0.1 },
    camOffsetZ: { value: 0.0, min: -10, max: 10, step: 0.1 },
    lookOffsetX: { value: 0.3, min: -5, max: 5, step: 0.1 },
    lookOffsetY: { value: -0.2, min: -5, max: 5, step: 0.1 },
    lookOffsetZ: { value: 0.0, min: -5, max: 5, step: 0.1 },
  });

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={computerPos}
      cameraOffset={[dev.camOffsetX, dev.camOffsetY, dev.camOffsetZ]}
      lookAtOffset={[dev.lookOffsetX, dev.lookOffsetY, dev.lookOffsetZ]}
      onReady={setCloseupReady}
    />
  );
}
