// src/features/profile/CameraFollow.tsx
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useStarInteractionStore } from '../../stores/starInteractionStore';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import { useGridWalkInteractionStore } from '../../stores/gridWalkInteractionStore';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';

interface CameraFollowProps {
  targetRef: React.RefObject<THREE.Group | null>;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
  viewMode: 'overhead' | 'shoulder';
  isIntroActive?: boolean; // 로딩 화면이 덮여있는지(인트로 대기 상태인지) 확인하는 Prop
  onIntroTransitionEnd?: () => void;
}

const OVERHEAD_OFFSET = new THREE.Vector3(15, 15, 15);
const OVERHEAD_FOV = 20;

const SHOULDER_OFFSET = new THREE.Vector3(0, 3, 8);
const SHOULDER_FOV = 55;

// [인트로 연출 설정] 우주 위쪽 멀리서 줌인되는 느낌
const INTRO_OFFSET = new THREE.Vector3(0, 120, 60);
const INTRO_FOV = 50;

const tempCurrentTargetPos = new THREE.Vector3();
const tempFinalTargetPos = new THREE.Vector3();
const tempDeltaPos = new THREE.Vector3();
const tempTargetCamPos = new THREE.Vector3();
const headOffset = new THREE.Vector3(0, 1.5, 0);
const footOffset = new THREE.Vector3(0, 0, 0);

export default function CameraFollow({ targetRef, orbitRef, viewMode, isIntroActive = false, onIntroTransitionEnd }: CameraFollowProps) {
  const { camera } = useThree();

  const prevTargetPos = useRef(new THREE.Vector3());
  const isTransitioning = useRef(true);
  const isIntroTransition = useRef(true); // 인트로 낙하 애니메이션 중인지 여부
  const prevViewMode = useRef(viewMode);
  const isFirstFrame = useRef(true);
  const introTransitionEndFired = useRef(false);
  const getIsAnyCloseup = () => {
    const computerMode = useComputerInteractionStore.getState().mode;
    const walkMode = useGridWalkInteractionStore.getState().mode;
    const telescopeMode = useTelescopeInteractionStore.getState().mode;  // 추가
    return (
      useStarInteractionStore.getState().mode === 'closeup' ||
      useRepoListInteractionStore.getState().mode === 'closeup' ||
      useKioskInteractionStore.getState().mode === 'closeup' ||
      computerMode === 'closeup' ||
      walkMode === 'walking' ||
      walkMode === 'transitioning' ||
      telescopeMode === 'transitioning'  // 추가
    );
  };

  const prevIsCloseupRef = useRef(getIsAnyCloseup());

  useEffect(() => {
    if (prevViewMode.current !== viewMode) {
      isTransitioning.current = true;
      prevViewMode.current = viewMode;
    }
  }, [viewMode]);

  useFrame((_, delta) => {
    const currentIsCloseup = getIsAnyCloseup();

    // closeup → 일반 모드 전환 시 lerp 복원 재활성화
    if (prevIsCloseupRef.current && !currentIsCloseup) {
      isTransitioning.current = true;
    }
    prevIsCloseupRef.current = currentIsCloseup;

    // closeup 중이면 CameraFollow는 손 떼기 (CloseupController가 카메라 제어)
    if (currentIsCloseup) return;

    if (!targetRef.current || !orbitRef.current) return;
    targetRef.current.getWorldPosition(tempCurrentTargetPos);

    const currentLookAtOffset = viewMode === 'shoulder' ? headOffset : footOffset;
    tempFinalTargetPos.copy(tempCurrentTargetPos).add(currentLookAtOffset);

    if (isFirstFrame.current) {
      prevTargetPos.current.copy(tempFinalTargetPos);
      isFirstFrame.current = false;
    }

    // 1. 인트로 대기 모드 (로딩 화면 중일 때 까마득히 높은 곳에서 스탠바이)
    if (isIntroActive) {
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = INTRO_FOV;
        camera.updateProjectionMatrix();
      }
      tempTargetCamPos.copy(tempFinalTargetPos).add(INTRO_OFFSET);
      camera.position.copy(tempTargetCamPos);
      orbitRef.current.target.copy(tempFinalTargetPos);
      orbitRef.current.update();
      return; // 로딩 중에는 카메라를 강제 고정하고 렌더링 중단
    }

    // 2. 인트로 "슈우우욱" 떨어지는 줌인 연출
    if (isIntroTransition.current) {
      const targetOffset = viewMode === 'overhead' ? OVERHEAD_OFFSET : SHOULDER_OFFSET;
      const targetFov = viewMode === 'overhead' ? OVERHEAD_FOV : SHOULDER_FOV;

      if (camera instanceof THREE.PerspectiveCamera) {
        // 인트로 낙하는 묵직하고 시네마틱하게 (2.5 * delta)
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 2.5 * delta);
        camera.updateProjectionMatrix();
      }

      tempTargetCamPos.copy(tempFinalTargetPos).add(targetOffset);
      camera.position.lerp(tempTargetCamPos, 2.5 * delta);
      orbitRef.current.target.lerp(tempFinalTargetPos, 2.5 * delta);

      // 목표 위치에 도달하면 인트로 및 전환 상태 모두 종료
      if (camera.position.distanceTo(tempTargetCamPos) < 0.5) {
        isIntroTransition.current = false;
        isTransitioning.current = false;
        if (!introTransitionEndFired.current) {
          introTransitionEndFired.current = true;
          onIntroTransitionEnd?.();
        }
      }
    }
    // 3. 뷰 모드 간 전환 (버튼 클릭 시)
    else if (isTransitioning.current) {
      const targetOffset = viewMode === 'overhead' ? OVERHEAD_OFFSET : SHOULDER_OFFSET;
      const targetFov = viewMode === 'overhead' ? OVERHEAD_FOV : SHOULDER_FOV;

      if (camera instanceof THREE.PerspectiveCamera) {
        // 버튼을 통한 일반 전환은 조금 더 빠르고 경쾌하게 (4 * delta)
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 4 * delta);
        camera.updateProjectionMatrix();
      }

      tempTargetCamPos.copy(tempFinalTargetPos).add(targetOffset);
      camera.position.lerp(tempTargetCamPos, 4 * delta);
      orbitRef.current.target.lerp(tempFinalTargetPos, 4 * delta);

      if (camera.position.distanceTo(tempTargetCamPos) < 0.5) {
        isTransitioning.current = false;
      }
    }
    // 4. 자유 조작 모드
    else {
      tempDeltaPos.subVectors(tempFinalTargetPos, prevTargetPos.current);
      camera.position.add(tempDeltaPos);
      orbitRef.current.target.copy(tempFinalTargetPos);
    }

    prevTargetPos.current.copy(tempFinalTargetPos);
    orbitRef.current.update();
  });

  return null;
}
