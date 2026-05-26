// src/features/profile/components/contribution/GridWalkCameraController.tsx
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useGridWalkInteractionStore } from '../../stores/gridWalkInteractionStore';
import { useInputLockStore } from '../../stores/inputLockStore';

interface GridWalkCameraControllerProps {
  characterRef: React.RefObject<THREE.Group | null>;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
}

export default function GridWalkCameraController({
  characterRef,
  orbitRef,
}: GridWalkCameraControllerProps) {
  const { camera } = useThree();

  const wasActive = useRef(false);
  const isRestoring = useRef(false);

  // 원래 카메라 상태를 저장하기 위한 Ref
  const savedPos = useRef(new THREE.Vector3());
  const savedTarget = useRef(new THREE.Vector3());

  // 연산용 임시 변수들 (매 프레임 GC 방지)
  const charPos = useRef(new THREE.Vector3()).current;
  const tmpForward = useRef(new THREE.Vector3()).current;
  const tmpDesired = useRef(new THREE.Vector3()).current;

  // ESC 감지 시
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const mode = useGridWalkInteractionStore.getState().mode;
        if (mode === 'walking') {
          useGridWalkInteractionStore.getState().setTransitioning();

          // savedPos 복귀 제거 — CameraFollow에 위임
          setTimeout(() => {
            isRestoring.current = true;
          }, 800);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useFrame((_, delta) => {
    const mode = useGridWalkInteractionStore.getState().mode;
    const active = mode === 'transitioning' || mode === 'walking';

    // 1. 활성화 진입 시 카메라 상태 백업
    if (active && !wasActive.current) {
      savedPos.current.copy(camera.position);
      savedTarget.current.copy(orbitRef.current?.target ?? new THREE.Vector3());
      wasActive.current = true;
      isRestoring.current = false;
    }

    // 2. 걷기 모드 진행 / 진입 중 카메라 추적
    if (active && !isRestoring.current) {
      if (characterRef.current) {
        characterRef.current.getWorldPosition(charPos);

        // 목표 포지션: 캐릭터 뒤 1.5, 위 1.2
        // 월드 좌표 기준 고정 오프셋 [0, 1.2, 1.5]
        const targetCamPos = charPos.clone().add(new THREE.Vector3(0, 1.2, 1.5));

        // 카메라 위치 lerp (delta * 3)
        camera.position.lerp(targetCamPos, delta * 3);

        // 카메라 lookAt lerp (부드럽게 회전)
        camera.getWorldDirection(tmpForward);
        tmpDesired.copy(charPos).sub(camera.position).normalize();
        tmpForward.lerp(tmpDesired, Math.min(delta * 6, 1));
        camera.lookAt(camera.position.clone().add(tmpForward));

        // OrbitControls 타겟도 캐릭터 위치로 갱신하여 드래그 중복 오류 방지
        if (orbitRef.current) {
          orbitRef.current.target.copy(charPos);
          orbitRef.current.update();
        }
      }
    }

    // 3. 복귀 모드 진행 (ESC 종료 후)
    if (isRestoring.current) {
      // savedPos 복귀 대신 즉시 exitWalk → CameraFollow가 isTransitioning으로 처리
      isRestoring.current = false;
      wasActive.current = false;
      useGridWalkInteractionStore.getState().exitWalk();
      useInputLockStore.getState().unlock();
    }
  });

  return null;
}
