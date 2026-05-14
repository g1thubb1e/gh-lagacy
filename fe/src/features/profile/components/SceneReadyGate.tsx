import { useEffect } from 'react';
import { useProgress } from '@react-three/drei';

interface SceneReadyGateProps {
  onReady: () => void;
}

export default function SceneReadyGate({ onReady }: SceneReadyGateProps) {
  const { active, progress } = useProgress();

  useEffect(() => {
    if (!active && progress >= 100) {
      onReady();
    }
  }, [active, progress, onReady]);

  return null;
}
