// src/components/profile/CameraFollow.tsx
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

interface CameraFollowProps {
  targetRef: React.RefObject<THREE.Group | null>;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
  viewMode: 'overhead' | 'shoulder';
}

const OVERHEAD_OFFSET = new THREE.Vector3(15, 15, 15);
const OVERHEAD_FOV = 25;

const SHOULDER_OFFSET = new THREE.Vector3(0, 3, 8);
const SHOULDER_FOV = 55;

export default function CameraFollow({ targetRef, orbitRef, viewMode }: CameraFollowProps) {
  const { camera } = useThree();

  // 상태 관리 Refs
  const prevTargetPos = useRef(new THREE.Vector3()); // 이전 프레임의 캐릭터 위치
  const isTransitioning = useRef(true); // 뷰 모드 전환 중인지 여부 (처음 시작 시 true)
  const prevViewMode = useRef(viewMode);
  const isFirstFrame = useRef(true);

  // 뷰 모드가 변경되면 전환(Transition) 모드 활성화
  useEffect(() => {
    if (prevViewMode.current !== viewMode) {
      isTransitioning.current = true;
      prevViewMode.current = viewMode;
    }
  }, [viewMode]);

  useFrame((_, delta) => {
    if (!targetRef.current || !orbitRef.current) return;

    // 1. 현재 캐릭터의 실제 월드 좌표 구하기
    const currentTargetPos = new THREE.Vector3();
    targetRef.current.getWorldPosition(currentTargetPos);

    // 2. 숄더뷰일 때 캐릭터 발밑이 아닌 머리 쪽을 바라보도록 보정
    const lookAtOffset = viewMode === 'shoulder' ? new THREE.Vector3(0, 1.5, 0) : new THREE.Vector3(0, 0, 0);
    const finalTargetPos = currentTargetPos.clone().add(lookAtOffset);

    // 첫 프레임 초기화 방어 로직 (순간이동 튀는 현상 방지)
    if (isFirstFrame.current) {
      prevTargetPos.current.copy(finalTargetPos);
      isFirstFrame.current = false;
    }

    if (isTransitioning.current) {
      // --------------------------------------------------------
      // [상태 1] 자동 전환 모드 : 지정된 오프셋으로 카메라 강제 이동
      // --------------------------------------------------------
      const targetOffset = viewMode === 'overhead' ? OVERHEAD_OFFSET : SHOULDER_OFFSET;
      const targetFov = viewMode === 'overhead' ? OVERHEAD_FOV : SHOULDER_FOV;

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 4 * delta);
        camera.updateProjectionMatrix();
      }

      const targetCamPos = finalTargetPos.clone().add(targetOffset);
      camera.position.lerp(targetCamPos, 4 * delta);
      orbitRef.current.target.lerp(finalTargetPos, 4 * delta);

      // 목표 위치에 충분히 가까워지면 자유 조작 모드로 전환
      if (camera.position.distanceTo(targetCamPos) < 0.5) {
        isTransitioning.current = false;
      }
    } else {
      // --------------------------------------------------------
      // [상태 2] 자유 조작 모드 : 마우스 조작 허용 & 캐릭터 따라가기
      // --------------------------------------------------------
      // 이전 프레임 대비 캐릭터가 얼만큼 이동했는지(Delta) 계산
      const deltaPos = new THREE.Vector3().subVectors(finalTargetPos, prevTargetPos.current);

      // 캐릭터가 이동한 만큼만 카메라와 타겟의 위치를 똑같이 더해줌
      // -> OrbitControls의 각도와 줌 거리를 훼손하지 않음!
      camera.position.add(deltaPos);
      orbitRef.current.target.copy(finalTargetPos);
    }

    // 다음 프레임을 위해 현재 위치 저장 및 컨트롤 업데이트
    prevTargetPos.current.copy(finalTargetPos);
    orbitRef.current.update();
  });

  return null;
}
