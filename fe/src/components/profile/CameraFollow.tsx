// src/components/profile/CameraFollow.tsx
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

interface CameraFollowProps {
  targetRef: React.RefObject<THREE.Group | null>;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
  viewMode: 'overhead' | 'shoulder'; // 뷰 모드 prop 추가
}

// 오버헤드 뷰 설정 (가짜 직교 뷰)
const OVERHEAD_OFFSET = new THREE.Vector3(15, 15, 15);
const OVERHEAD_FOV = 25;

// 숄더뷰 설정 (TPS 뷰)
const SHOULDER_OFFSET = new THREE.Vector3(0, 3, 8);
const SHOULDER_FOV = 55;

const tempWorldPos = new THREE.Vector3();
const tempCamTarget = new THREE.Vector3();
const currentOffset = new THREE.Vector3().copy(OVERHEAD_OFFSET); // 초기 오프셋

export default function CameraFollow({ targetRef, orbitRef, viewMode }: CameraFollowProps) {
  const { camera } = useThree();

  useFrame((_, delta) => {
    if (!targetRef.current) return;

    // 1. 상태에 따른 목표 오프셋과 FOV 설정
    const targetOffset = viewMode === 'overhead' ? OVERHEAD_OFFSET : SHOULDER_OFFSET;
    const targetFov = viewMode === 'overhead' ? OVERHEAD_FOV : SHOULDER_FOV;

    // 2. 현재 오프셋과 FOV를 목표값으로 부드럽게 전환
    currentOffset.lerp(targetOffset, 4 * delta);

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 4 * delta);
      camera.updateProjectionMatrix();
    }

    // 3. 카메라 위치 업데이트
    targetRef.current.getWorldPosition(tempWorldPos);
    camera.position.lerp(tempCamTarget.copy(tempWorldPos).add(currentOffset), 0.08);

    // 4. 카메라 시선(Target) 업데이트
    if (orbitRef?.current) {
      // 숄더뷰일 때는 캐릭터 머리 쪽을, 오버헤드일 때는 발밑을 바라보도록 보정
      const lookAtOffset = viewMode === 'shoulder' ? new THREE.Vector3(0, 1.5, 0) : new THREE.Vector3(0, 0, 0);
      orbitRef.current.target.lerp(tempWorldPos.clone().add(lookAtOffset), 0.08);
      orbitRef.current.update();
    }
  });

  return null;
}
