import { useDevControls } from '../../../../hooks/useDevControls';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import CloseupController from '../star/CloseupController';

export default function RepoListCloseupController() {
  const mode = useRepoListInteractionStore((s) => s.mode);
  const repoListPos = useRepoListInteractionStore((s) => s.repoListWorldPosition);
  const setCloseupReady = useRepoListInteractionStore((s) => s.setCloseupReady);

  const dev = useDevControls('RepoListCloseup', {
    camX: { value: -5.3, min: -15, max: 15, step: 0.1 },
    camY: { value: 0.5, min: -5, max: 10, step: 0.1 },
    camZ: { value: 1.8, min: -15, max: 15, step: 0.1 },
    lookX: { value: -1.7, min: -5, max: 5, step: 0.1 },
    lookY: { value: 0.0, min: -3, max: 3, step: 0.1 },
    lookZ: { value: 0.0, min: -5, max: 5, step: 0.1 },
  });

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={repoListPos}
      cameraOffset={[dev.camX, dev.camY, dev.camZ]}
      lookAtOffset={[dev.lookX, dev.lookY, dev.lookZ]}
      onReady={setCloseupReady}
    />
  );
}
