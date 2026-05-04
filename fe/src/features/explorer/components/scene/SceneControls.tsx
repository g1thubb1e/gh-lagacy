import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import * as THREE from 'three';

import { CAMERA_INITIAL_POS, CAMERA_TARGET } from '../../constants/scene';

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues' | null;

export function SceneControls({ trackedObject, selectedPart }: { trackedObject: THREE.Object3D | null, selectedPart: SelectedPart }) {
  const controlsRef = useRef<CameraControls>(null)
  const isTracking = useRef(false)
  const vec = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.normalizeRotations()
    }

    if (trackedObject && controlsRef.current && selectedPart) {
      isTracking.current = true;
      trackedObject.getWorldPosition(vec);

      const offset = new THREE.Vector3(3, 2, 6);
      if (selectedPart === 'commits') offset.set(0, 8, 10);
      else if (selectedPart === 'prs') offset.set(4, 2, 4);
      else if (selectedPart === 'issues') offset.set(-4, -1, 4);

      // Perform an initial fly-in transition
      controlsRef.current.setLookAt(
        vec.x + offset.x, vec.y + offset.y, vec.z + offset.z,
        vec.x, vec.y, vec.z,
        true
      );
    } else if (!trackedObject && controlsRef.current) {
      isTracking.current = false;
      controlsRef.current.setLookAt(
        CAMERA_INITIAL_POS[0], CAMERA_INITIAL_POS[1], CAMERA_INITIAL_POS[2],
        CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2],
        true
      )
    }
  }, [trackedObject, selectedPart])

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    if (!isTracking.current) {
      // Slow rotation when in overview mode
      controlsRef.current.azimuthAngle += delta * 0.1
    } else if (trackedObject) {
      // If we are tracking, we just continuously update the target without a smooth transition
      // But only if the user is not actively dragging the camera to look around
      if (!controlsRef.current.active) {
        trackedObject.getWorldPosition(vec);
        controlsRef.current.setTarget(vec.x, vec.y, vec.z, false);
      }
    }
  })

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      minDistance={5}
      maxDistance={60}
      minPolarAngle={Math.PI / 4}
      maxPolarAngle={Math.PI / 1.5}
      mouseButtons={{
        left: 1, // ACTION.ROTATE
        middle: 8, // ACTION.DOLLY
        right: 0, // ACTION.NONE
        wheel: 8 // ACTION.DOLLY
      }}
      touches={{
        one: 32, // ACTION.TOUCH_ROTATE
        two: 1024, // ACTION.TOUCH_DOLLY_PAN
        three: 0 // ACTION.NONE
      }}
      dollySpeed={0.5}
      smoothTime={0.4} // Re More immediate stop when dragging
      smoothTime={0.4}
    />
  )
}
