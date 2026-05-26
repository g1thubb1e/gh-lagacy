import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import CloseupController from '../star/CloseupController';

const REPO_CAM_OFFSET: [number, number, number] = [-5.3, 0.5, 1.8];
const REPO_LOOK_OFFSET: [number, number, number] = [-1.7, 0.0, 0.0];

export default function RepoListCloseupController() {
  const mode = useRepoListInteractionStore((s) => s.mode);
  const repoListPos = useRepoListInteractionStore((s) => s.repoListWorldPosition);
  const setCloseupReady = useRepoListInteractionStore((s) => s.setCloseupReady);

  return (
    <CloseupController
      active={mode === 'closeup'}
      targetPosition={repoListPos}
      cameraOffset={REPO_CAM_OFFSET}
      lookAtOffset={REPO_LOOK_OFFSET}
      onReady={setCloseupReady}
    />
  );
}
