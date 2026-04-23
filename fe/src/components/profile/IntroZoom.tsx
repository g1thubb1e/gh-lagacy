// src/components/profile/IntroZoom.tsx
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';

interface IntroZoomProps {
  onFinished?: () => void;
}

export default function IntroZoom({ onFinished }: IntroZoomProps) {
  const { camera } = useThree();
  const finishedRef = useRef(false);
  const TARGET_ZOOM = 65;
  const START_ZOOM = 20; // 5(너무 멂)와 30(너무 가까움) 사이의 적정값으로 조절

  useEffect(() => {
    // 마운트 시점에 즉시 카메라 줌 초기화하여 딜레이 방지
    camera.zoom = START_ZOOM;
    camera.updateProjectionMatrix();
  }, [camera]);

  useFrame((_, delta) => {
    if (finishedRef.current) return;

    // 보간 계수를 2.0으로 조정하여 너무 급격하지 않게 진행
    // 이동 거리(10 -> 65)가 확보되어야 '움직임'이 눈에 보입니다.
    camera.zoom = THREE.MathUtils.lerp(camera.zoom, TARGET_ZOOM, delta * 1.5);
    camera.updateProjectionMatrix();

    // 목표값 도달 판정 범위를 살짝 넓혀 자연스럽게 마무리
    if (Math.abs(camera.zoom - TARGET_ZOOM) < 0.2) {
      camera.zoom = TARGET_ZOOM;
      camera.updateProjectionMatrix();
      finishedRef.current = true;
      onFinished?.();
    }
  });

  return null;
}
