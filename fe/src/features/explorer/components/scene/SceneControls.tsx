import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { CameraControls } from '@react-three/drei';
import * as THREE from 'three';

import { CAMERA_INITIAL_POS, CAMERA_TARGET } from '../../constants/scene';

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues' | null;

export function SceneControls({ trackedObject, selectedPart, planetScale = 1, planetPosition = [0, 0, 0] }: { trackedObject: THREE.Object3D | null, selectedPart: SelectedPart, planetScale?: number, planetPosition?: [number, number, number] }) {
  const controlsRef = useRef<CameraControls>(null)
  const isTracking = useRef(false)
  const vec = useMemo(() => new THREE.Vector3(), [])
  const currentPos = useMemo(() => new THREE.Vector3(), [])
  const currentTarget = useMemo(() => new THREE.Vector3(), [])
  const idealPos = useMemo(() => new THREE.Vector3(), [])
  const idealTarget = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => new THREE.Vector3(), [])
  const transitionTimeRemaining = useRef(0);
  const lastTrackedPos = useRef<THREE.Vector3 | null>(null);

  // Sync prop changes immediately during render to avoid frame-loop race conditions
  const prevTrackedObject = useRef<THREE.Object3D | null>(null);
  const prevSelectedPart = useRef<SelectedPart | null>(null);
  if (trackedObject !== prevTrackedObject.current || selectedPart !== prevSelectedPart.current) {
    prevTrackedObject.current = trackedObject;
    prevSelectedPart.current = selectedPart;
    lastTrackedPos.current = null;
  }

  // ── Manual zoom state ──
  // Instead of relying on CameraControls' built-in wheel→dolly (which conflicts
  // with our useFrame setLookAt calls), we track zoom as a multiplier on the
  // camera-to-target distance and apply it ourselves inside useFrame.
  const zoomMultiplier = useRef(1.0);
  const isWheeling = useRef(false);
  const wheelTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!controlsRef.current) return;

      // Mark as wheeling to prevent target resets
      isWheeling.current = true;
      if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
      wheelTimeoutRef.current = setTimeout(() => {
        isWheeling.current = false;
      }, 200);

      // Cancel any active transition so the zoom takes effect immediately
      transitionTimeRemaining.current = 0;

      // Adjust zoom multiplier based on scroll direction
      const zoomDelta = e.deltaY > 0 ? 1.03 : 0.97;
      zoomMultiplier.current = THREE.MathUtils.clamp(
        zoomMultiplier.current * zoomDelta,
        0.15,  // max zoom in (very close)
        4.0    // max zoom out (very far)
      );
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
    // Reset zoom when switching targets
    zoomMultiplier.current = 1.0;
    // Reset last tracked position when changing targets
    lastTrackedPos.current = null;
  }, [trackedObject, selectedPart])

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const dt = Math.min(delta, 0.1);

    // If the user interacts via drag during transition, cancel it
    if (controlsRef.current.active) {
      transitionTimeRemaining.current = 0;
    }

    const zoom = zoomMultiplier.current;

    if (!isTracking.current) {
      if (transitionTimeRemaining.current > 0) {
        transitionTimeRemaining.current -= dt;
        controlsRef.current.getPosition(currentPos);
        controlsRef.current.getTarget(currentTarget);

        idealPos.set(CAMERA_INITIAL_POS[0], CAMERA_INITIAL_POS[1], CAMERA_INITIAL_POS[2]);
        idealTarget.set(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]);

        // Apply zoom: scale the position relative to the target
        const dir = idealPos.clone().sub(idealTarget).multiplyScalar(zoom);
        idealPos.copy(idealTarget).add(dir);

        const alpha = 1 - Math.exp(-5 * dt);
        currentPos.lerp(idealPos, alpha);
        currentTarget.lerp(idealTarget, alpha);

        controlsRef.current.setLookAt(
          currentPos.x, currentPos.y, currentPos.z,
          currentTarget.x, currentTarget.y, currentTarget.z,
          false
        );
      } else {
        // Slow rotation when in overview mode
        controlsRef.current.azimuthAngle += dt * 0.1

        // Gradually reset zoom back to 1.0 when not actively scrolling
        if (!isWheeling.current && Math.abs(zoomMultiplier.current - 1.0) > 0.005) {
          zoomMultiplier.current = THREE.MathUtils.lerp(zoomMultiplier.current, 1.0, 1 - Math.exp(-1.5 * dt));
        }

        // Apply zoom by adjusting the distance from the target
        const baseDistance = new THREE.Vector3(
          CAMERA_INITIAL_POS[0], CAMERA_INITIAL_POS[1], CAMERA_INITIAL_POS[2]
        ).distanceTo(new THREE.Vector3(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]));
        const desiredDistance = baseDistance * zoomMultiplier.current;
        const currentDistance = controlsRef.current.distance;

        // Smoothly interpolate to desired distance
        if (Math.abs(currentDistance - desiredDistance) > 0.01) {
          const lerpedDistance = THREE.MathUtils.lerp(currentDistance, desiredDistance, 1 - Math.exp(-8 * dt));
          controlsRef.current.dolly(currentDistance - lerpedDistance, false);
        }
      }
    } else if (trackedObject) {
      trackedObject.updateWorldMatrix(true, false);
      trackedObject.getWorldPosition(vec);

      // Orbital follow: Translate the camera position and target by the movement delta of the tracked object
      if (lastTrackedPos.current) {
        const deltaVec = vec.clone().sub(lastTrackedPos.current);
        if (deltaVec.lengthSq() > 0.000001) {
          controlsRef.current.getPosition(currentPos);
          controlsRef.current.getTarget(currentTarget);
          controlsRef.current.setLookAt(
            currentPos.x + deltaVec.x,
            currentPos.y + deltaVec.y,
            currentPos.z + deltaVec.z,
            currentTarget.x + deltaVec.x,
            currentTarget.y + deltaVec.y,
            currentTarget.z + deltaVec.z,
            false
          );
        }
      }

      if (!lastTrackedPos.current) {
        lastTrackedPos.current = new THREE.Vector3();
      }
      lastTrackedPos.current.copy(vec);

      if (transitionTimeRemaining.current > 0) {
        transitionTimeRemaining.current -= dt;

        // Dynamic distance factor based on planet size
        // For planet/commits, we need more space. For asteroids, we want to be closer.
        const isAsteroid = selectedPart === 'prs' || selectedPart === 'issues';
        const distFactor = isAsteroid
          ? Math.max(planetScale * 0.4, 0.5) // Much smaller factor for small asteroids
          : Math.max(planetScale * 1.4, 0.8);

        offset.set(5 * distFactor, 3 * distFactor, 10 * distFactor);
        if (selectedPart === 'commits') offset.set(0, 10 * distFactor, 12 * distFactor);
        else if (selectedPart === 'prs') offset.set(2.5 * distFactor, 1.5 * distFactor, 4 * distFactor);
        else if (selectedPart === 'issues') offset.set(-3 * distFactor, -1.5 * distFactor, 4 * distFactor);

        // Apply zoom to offset
        offset.multiplyScalar(zoom);

        const pPos = new THREE.Vector3(planetPosition[0], planetPosition[1], planetPosition[2]);

        // Build a local coordinate basis so the camera is always positioned OUTWARD from the planet
        const rad = new THREE.Vector3(vec.x - pPos.x, 0, vec.z - pPos.z);
        if (rad.lengthSq() < 0.001) rad.set(0, 0, 1);
        rad.normalize();
        const up = new THREE.Vector3(0, 1, 0);
        const right = new THREE.Vector3().crossVectors(up, rad).normalize();

        idealPos.copy(vec)
          .add(right.multiplyScalar(offset.x))
          .add(up.multiplyScalar(offset.y))
          .add(rad.multiplyScalar(offset.z));

        controlsRef.current.getPosition(currentPos);
        controlsRef.current.getTarget(currentTarget);

        const alpha = 1 - Math.exp(-5 * dt);

        // Spherical lerp around the planet to avoid flying through the core
        const startDir = currentPos.clone().sub(pPos);
        const endDir = idealPos.clone().sub(pPos);
        
        const startDist = startDir.length();
        const endDist = endDir.length();
        
        if (startDist > 0.001 && endDist > 0.001) {
          startDir.normalize();
          endDir.normalize();
          
          // Find the precise rotation from start to end direction
          const q = new THREE.Quaternion().setFromUnitVectors(startDir, endDir);
          
          // Apply only a fraction (alpha) of that rotation
          const qInterpolated = new THREE.Quaternion().identity().slerp(q, alpha);
          const currentDir = startDir.clone().applyQuaternion(qInterpolated);
          
          const currentDist = THREE.MathUtils.lerp(startDist, endDist, alpha);
          currentPos.copy(pPos).add(currentDir.multiplyScalar(currentDist));
        } else {
          currentPos.lerp(idealPos, alpha);
        }

        currentTarget.lerp(vec, alpha);

        controlsRef.current.setLookAt(
          currentPos.x, currentPos.y, currentPos.z,
          currentTarget.x, currentTarget.y, currentTarget.z,
          false
        );
      } else {
        // Apply zoom by adjusting distance
        controlsRef.current.getPosition(currentPos);
        const baseDistance = currentPos.distanceTo(vec);
        // Compute what the un-zoomed distance would be
        const isAsteroid = selectedPart === 'prs' || selectedPart === 'issues';
        const distFactor = isAsteroid
          ? Math.max(planetScale * 0.4, 0.5)
          : Math.max(planetScale * 1.4, 0.8);
        const defaultOffset = new THREE.Vector3(5 * distFactor, 3 * distFactor, 10 * distFactor);
        if (selectedPart === 'commits') defaultOffset.set(0, 10 * distFactor, 12 * distFactor);
        else if (selectedPart === 'prs') defaultOffset.set(2.5 * distFactor, 1.5 * distFactor, 4 * distFactor);
        else if (selectedPart === 'issues') defaultOffset.set(-3 * distFactor, -1.5 * distFactor, 4 * distFactor);
        const desiredDistance = defaultOffset.length() * zoom;

        if (Math.abs(baseDistance - desiredDistance) > 0.05) {
          const diff = baseDistance - desiredDistance;
          controlsRef.current.dolly(diff * 0.1, false);
        }
      }
    }
  })


  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      minDistance={1}
      maxDistance={120}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 1.5}
      truckSpeed={0}
      dollyToCursor={false}
      mouseButtons={{
        left: 1,   // ACTION.ROTATE
        middle: 0, // ACTION.NONE
        right: 0,  // ACTION.NONE
        wheel: 0   // ACTION.NONE — we handle zoom manually
      }}
      touches={{
        one: 32,   // ACTION.TOUCH_ROTATE
        two: 256,  // ACTION.TOUCH_DOLLY
        three: 0   // ACTION.NONE
      }}
      dollySpeed={1.0}
      smoothTime={0.25}
    />
  )
}
