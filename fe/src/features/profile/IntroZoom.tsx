// src/components/profile/IntroZoom.tsx
import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

interface IntroZoomProps {
  isTriggered: boolean;
  onFinished?: () => void;
}

export default function IntroZoom({ isTriggered, onFinished }: IntroZoomProps) {
  const { camera } = useThree();
  const finishedRef = useRef(false);
  const frameCountRef = useRef(0);

  const TARGET_ZOOM = 65;
  const START_ZOOM = 5;

  // ★ 마운트 즉시 카메라 zoom을 5로 강제 설정
  useEffect(() => {
    camera.zoom = START_ZOOM;
    camera.updateProjectionMatrix();
  }, [camera]);

  useFrame((_, delta) => {
    if (finishedRef.current) return;

    if (frameCountRef.current < 30) {
      frameCountRef.current++;
    }

    if (!isTriggered) {
      // triggered 전에는 zoom을 5로 유지
      camera.zoom = START_ZOOM;
      camera.updateProjectionMatrix();
      return;
    }

    if (frameCountRef.current < 10) return;

    camera.zoom = THREE.MathUtils.lerp(camera.zoom, TARGET_ZOOM, delta * 1.5);
    camera.updateProjectionMatrix();

    if (Math.abs(camera.zoom - TARGET_ZOOM) < 0.2) {
      camera.zoom = TARGET_ZOOM;
      camera.updateProjectionMatrix();
      finishedRef.current = true;
      onFinished?.();
    }
  });

  return null;
}
