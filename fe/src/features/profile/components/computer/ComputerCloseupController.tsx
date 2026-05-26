// src/features/profile/components/computer/ComputerCloseupController.tsx
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import CloseupController from '../star/CloseupController';

const CAM_OFFSET: [number, number, number] = [0.7, 0.0, 0.0];
const LOOK_OFFSET: [number, number, number] = [0.3, -0.2, 0.0];

export default function ComputerCloseupController() {
  const mode = useComputerInteractionStore((s) => s.mode);
  const computerPos = useComputerInteractionStore((s) => s.computerWorldPosition);
  const setCloseupReady = useComputerInteractionStore((s) => s.setCloseupReady);

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={computerPos}
      cameraOffset={CAM_OFFSET}
      lookAtOffset={LOOK_OFFSET}
      onReady={setCloseupReady}
    />
  );
}
