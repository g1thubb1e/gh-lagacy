import { useDevControls } from '../../../../hooks/useDevControls';
import { useStarInteractionStore } from '../../stores/starInteractionStore';
import CloseupController from './CloseupController';

export default function StarCloseupController() {
  const mode = useStarInteractionStore((s) => s.mode);
  const starPos = useStarInteractionStore((s) => s.starWorldPosition);
  const setCloseupReady = useStarInteractionStore((s) => s.setCloseupReady);

  // LEVA_TEMP
  const dev = useDevControls('StarCloseup', {
    camX: { value: 10.5, min: -15, max: 15, step: 0.1 },
    camY: { value: 3.2, min: -5, max: 10, step: 0.1 },
    camZ: { value: -0.8, min: -15, max: 15, step: 0.1 },
    lookX: { value: 1.5, min: -5, max: 5, step: 0.1 },
    lookY: { value: 0.6, min: -3, max: 3, step: 0.1 },
    lookZ: { value: -1.1, min: -5, max: 5, step: 0.1 },
  });

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={starPos}
      cameraOffset={[dev.camX, dev.camY, dev.camZ]}
      lookAtOffset={[dev.lookX, dev.lookY, dev.lookZ]}
      onReady={setCloseupReady}
    />
  );
}
