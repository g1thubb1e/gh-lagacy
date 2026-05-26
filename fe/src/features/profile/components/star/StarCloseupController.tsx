import { useStarInteractionStore } from '../../stores/starInteractionStore';
import CloseupController from './CloseupController';

const CAM_OFFSET: [number, number, number] = [10.5, 3.2, -0.8];
const LOOK_OFFSET: [number, number, number] = [1.5, 0.6, -1.1];

export default function StarCloseupController() {
  const mode = useStarInteractionStore((s) => s.mode);
  const starPos = useStarInteractionStore((s) => s.starWorldPosition);
  const setCloseupReady = useStarInteractionStore((s) => s.setCloseupReady);

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={starPos}
      cameraOffset={CAM_OFFSET}
      lookAtOffset={LOOK_OFFSET}
      onReady={setCloseupReady}
    />
  );
}
