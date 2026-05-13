import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import * as THREE from 'three';

import { CAMERA_INITIAL_POS, CAMERA_TARGET } from '../../constants/scene';

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues' | null;

export function SceneControls({ trackedObject, selectedPart, planetScale = 1 }: { trackedObject: THREE.Object3D | null, selectedPart: SelectedPart, planetScale?: number }) {
  const controlsRef = useRef<CameraControls>(null)
  const isTracking = useRef(false)
  const vec = useMemo(() => new THREE.Vector3(), [])
  const currentPos = useMemo(() => new THREE.Vector3(), [])
  const currentTarget = useMemo(() => new THREE.Vector3(), [])
  const idealPos = useMemo(() => new THREE.Vector3(), [])
  const idealTarget = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => new THREE.Vector3(), [])
  const transitionTimeRemaining = useRef(0);

  const isWheeling = useRef(false);
  const wheelTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleWheel = () => {
      isWheeling.current = true;
      if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
      wheelTimeoutRef.current = setTimeout(() => {
        isWheeling.current = false;
      }, 200);
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.normalizeRotations()
    }

    // Always update tracking state when props change
    isTracking.current = !!(trackedObject && selectedPart);
    transitionTimeRemaining.current = 1.5;
  }, [trackedObject, selectedPart])

  useFrame((_, delta) => {
    if (!controlsRef.current) return;

    // If the user interacts during transition, cancel it
    if (controlsRef.current.active || isWheeling.current) {
      transitionTimeRemaining.current = 0;
    }

    if (!isTracking.current) {
      if (transitionTimeRemaining.current > 0) {
        transitionTimeRemaining.current -= delta;
        controlsRef.current.getPosition(currentPos);
        controlsRef.current.getTarget(currentTarget);

        idealPos.set(CAMERA_INITIAL_POS[0], CAMERA_INITIAL_POS[1], CAMERA_INITIAL_POS[2]);
        idealTarget.set(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]);

        const alpha = 1 - Math.exp(-5 * delta);
        currentPos.lerp(idealPos, alpha);
        currentTarget.lerp(idealTarget, alpha);

        controlsRef.current.setLookAt(
          currentPos.x, currentPos.y, currentPos.z,
          currentTarget.x, currentTarget.y, currentTarget.z,
          false
        );
      } else {
        // Slow rotation when in overview mode
        controlsRef.current.azimuthAngle += delta * 0.1
      }
    } else if (trackedObject) {
      trackedObject.getWorldPosition(vec);

      if (transitionTimeRemaining.current > 0) {
        transitionTimeRemaining.current -= delta;

        // Dynamic distance factor based on planet size
        // For planet/commits, we need more space. For asteroids, we want to be closer.
        const isAsteroid = selectedPart === 'prs' || selectedPart === 'issues';
        const distFactor = isAsteroid 
          ? Math.max(planetScale * 0.4, 0.5) // Much smaller factor for small asteroids
          : Math.max(planetScale * 1.4, 0.8);

        offset.set(5 * distFactor, 3 * distFactor, 10 * distFactor);
        if (selectedPart === 'commits') offset.set(0, 10 * distFactor, 12 * distFactor);
        else if (selectedPart === 'prs') offset.set(2.5 * distFactor, 1.5 * distFactor, 4 * distFactor); // Closer look at PRs
        else if (selectedPart === 'issues') offset.set(-3 * distFactor, -1.5 * distFactor, 4 * distFactor); // Closer look at Issues


        idealPos.copy(vec).add(offset);

        controlsRef.current.getPosition(currentPos);
        controlsRef.current.getTarget(currentTarget);

        const alpha = 1 - Math.exp(-5 * delta);
        currentPos.lerp(idealPos, alpha);
        currentTarget.lerp(vec, alpha);

        controlsRef.current.setLookAt(
          currentPos.x, currentPos.y, currentPos.z,
          currentTarget.x, currentTarget.y, currentTarget.z,
          false
        );
      } else {
        // If we are tracking, we just continuously update the target without a smooth transition
        // But only if the user is not actively dragging the camera to look around or zooming
        if (!controlsRef.current.active && !isWheeling.current) {
          controlsRef.current.setTarget(vec.x, vec.y, vec.z, false);
        }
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
      truckSpeed={0} // Disable lateral movement (trucking)
      dollyToCursor={false} // Always zoom to center (target), not to cursor
      mouseButtons={{
        left: 1, // ACTION.ROTATE
        middle: 0, // ACTION.NONE
        right: 0, // ACTION.NONE
        wheel: 8 // ACTION.DOLLY
      }}
      touches={{
        one: 32, // ACTION.TOUCH_ROTATE
        two: 256, // ACTION.TOUCH_DOLLY
        three: 0 // ACTION.NONE
      }}
      dollySpeed={0.5}
      smoothTime={0.4}
    />
  )
}
