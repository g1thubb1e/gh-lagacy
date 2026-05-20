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
  
  const transitionProgress = useRef(1); // 0 to 1
  const startPosRef = useRef(new THREE.Vector3());
  const startTargetRef = useRef(new THREE.Vector3());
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
  const zoomMultiplier = useRef(1.0);
  const isWheeling = useRef(false);
  const wheelTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!controlsRef.current) return;
      isWheeling.current = true;
      if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
      wheelTimeoutRef.current = setTimeout(() => {
        isWheeling.current = false;
      }, 200);

      // Cancel transition on manual scroll
      transitionProgress.current = 1;

      const zoomDelta = e.deltaY > 0 ? 1.03 : 0.97;
      zoomMultiplier.current = THREE.MathUtils.clamp(
        zoomMultiplier.current * zoomDelta,
        0.15,
        4.0
      );
    };

    const handleControlStart = () => {
      transitionProgress.current = 1;
    };

    const controls = controlsRef.current;
    if (controls) {
      controls.addEventListener('controlstart', handleControlStart);
    }

    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      window.removeEventListener('wheel', handleWheel);
      if (controls) {
        controls.removeEventListener('controlstart', handleControlStart);
      }
      if (wheelTimeoutRef.current) clearTimeout(wheelTimeoutRef.current);
    };
  }, [controlsRef.current]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.normalizeRotations();
      controlsRef.current.getPosition(startPosRef.current);
      controlsRef.current.getTarget(startTargetRef.current);
    }

    isTracking.current = !!(trackedObject && selectedPart);
    transitionProgress.current = 0;
    zoomMultiplier.current = 1.0;
    lastTrackedPos.current = null;
  }, [trackedObject, selectedPart]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const dt = Math.min(delta, 0.1);

    const zoom = zoomMultiplier.current;

    if (!isTracking.current) {
      idealTarget.set(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]);
      idealPos.set(CAMERA_INITIAL_POS[0], CAMERA_INITIAL_POS[1], CAMERA_INITIAL_POS[2]);

      const dir = idealPos.clone().sub(idealTarget).multiplyScalar(zoom);
      idealPos.copy(idealTarget).add(dir);

      if (transitionProgress.current < 1) {
        transitionProgress.current += dt / 1.2; // smooth 1.2s transition
        if (transitionProgress.current > 1) transitionProgress.current = 1;

        const t = transitionProgress.current;
        const alpha = 1 - Math.pow(1 - t, 3); // Ease-out cubic

        // 1. Interpolate target
        currentTarget.copy(startTargetRef.current).lerp(idealTarget, alpha);

        // 2. Interpolate position spherically relative to look-at target
        const startRel = startPosRef.current.clone().sub(startTargetRef.current);
        const endRel = idealPos.clone().sub(idealTarget);
        
        const sStart = new THREE.Spherical().setFromVector3(startRel);
        const sEnd = new THREE.Spherical().setFromVector3(endRel);
        
        const r = THREE.MathUtils.lerp(sStart.radius, sEnd.radius, alpha);
        const p = THREE.MathUtils.lerp(sStart.phi, sEnd.phi, alpha);
        
        let diff = sEnd.theta - sStart.theta;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const theta = sStart.theta + diff * alpha;
        
        const sCurrent = new THREE.Spherical(r, p, theta);
        currentPos.setFromSpherical(sCurrent).add(currentTarget);

        controlsRef.current.setLookAt(
          currentPos.x, currentPos.y, currentPos.z,
          currentTarget.x, currentTarget.y, currentTarget.z,
          false
        );
      } else {
        controlsRef.current.azimuthAngle += dt * 0.1

        if (!isWheeling.current && Math.abs(zoomMultiplier.current - 1.0) > 0.005) {
          zoomMultiplier.current = THREE.MathUtils.lerp(zoomMultiplier.current, 1.0, 1 - Math.exp(-1.5 * dt));
        }

        const baseDistance = new THREE.Vector3(
          CAMERA_INITIAL_POS[0], CAMERA_INITIAL_POS[1], CAMERA_INITIAL_POS[2]
        ).distanceTo(new THREE.Vector3(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]));
        const desiredDistance = baseDistance * zoomMultiplier.current;
        const currentDistance = controlsRef.current.distance;

        if (Math.abs(currentDistance - desiredDistance) > 0.01) {
          const lerpedDistance = THREE.MathUtils.lerp(currentDistance, desiredDistance, 1 - Math.exp(-8 * dt));
          controlsRef.current.dolly(currentDistance - lerpedDistance, false);
        }
      }
    } else if (trackedObject) {
      trackedObject.updateWorldMatrix(true, false);
      trackedObject.getWorldPosition(vec);

      // Delta vec shifting to smoothly track orbiting bodies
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

      const isAsteroid = selectedPart === 'prs' || selectedPart === 'issues';
      const distFactor = isAsteroid
        ? Math.max(planetScale * 0.4, 0.5)
        : Math.max(planetScale * 1.4, 0.8);

      offset.set(5 * distFactor, 3 * distFactor, 10 * distFactor);
      if (selectedPart === 'commits') offset.set(0, 10 * distFactor, 12 * distFactor);
      else if (selectedPart === 'prs') offset.set(2.5 * distFactor, 1.5 * distFactor, 4 * distFactor);
      else if (selectedPart === 'issues') offset.set(-3 * distFactor, -1.5 * distFactor, 4 * distFactor);

      offset.multiplyScalar(zoom);
      idealPos.copy(vec).add(offset);
      idealTarget.copy(vec);

      if (transitionProgress.current < 1) {
        transitionProgress.current += dt / 1.2;
        if (transitionProgress.current > 1) transitionProgress.current = 1;

        const t = transitionProgress.current;
        const alpha = 1 - Math.pow(1 - t, 3); // Ease-out cubic

        // 1. Interpolate target
        currentTarget.copy(startTargetRef.current).lerp(idealTarget, alpha);

        // 2. Interpolate position spherically relative to look-at target
        const startRel = startPosRef.current.clone().sub(startTargetRef.current);
        const endRel = idealPos.clone().sub(idealTarget);
        
        const sStart = new THREE.Spherical().setFromVector3(startRel);
        const sEnd = new THREE.Spherical().setFromVector3(endRel);
        
        const r = THREE.MathUtils.lerp(sStart.radius, sEnd.radius, alpha);
        const p = THREE.MathUtils.lerp(sStart.phi, sEnd.phi, alpha);
        
        let diff = sEnd.theta - sStart.theta;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const theta = sStart.theta + diff * alpha;
        
        const sCurrent = new THREE.Spherical(r, p, theta);
        currentPos.setFromSpherical(sCurrent).add(currentTarget);

        controlsRef.current.setLookAt(
          currentPos.x, currentPos.y, currentPos.z,
          currentTarget.x, currentTarget.y, currentTarget.z,
          false
        );
      } else {
        controlsRef.current.getPosition(currentPos);
        const baseDistance = currentPos.distanceTo(vec);
        const desiredDistance = offset.length();

        // Dolly direction: positive = in, negative = out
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
        left: 1,
        middle: 0,
        right: 0,
        wheel: 0
      }}
      touches={{
        one: 32,
        two: 256,
        three: 0
      }}
      dollySpeed={1.0}
      smoothTime={0.25}
    />
  )
}
