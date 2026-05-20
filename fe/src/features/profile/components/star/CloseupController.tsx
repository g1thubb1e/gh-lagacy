// src/features/profile/components/star/CloseupController.tsx
import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface CloseupControllerProps {
  /** 클로즈업 활성 여부 */
  active: boolean;
  /** 대상 오브젝트의 월드 좌표 (별, 프로젝트 박스 등) */
  targetPosition: THREE.Vector3 | null;
  /** 대상 기준 카메라 오프셋 — 이 위치에서 대상을 바라봄 */
  cameraOffset?: [number, number, number];
  /** 카메라가 바라보는 지점의 대상 기준 오프셋 (박스 중앙 등) */
  lookAtOffset?: [number, number, number];
  /** lerp 속도 (0~1, 클수록 빠름) */
  lerpFactor?: number;
  /** 준비 완료 콜백 */
  onReady?: (ready: boolean) => void;
}

const DEFAULT_CAMERA_OFFSET: [number, number, number] = [2, 0, 4];
const DEFAULT_LOOK_OFFSET: [number, number, number] = [1, 0, 0];
const DEFAULT_LERP = 0.06;
const SNAP_THRESHOLD = 0.005;

export default function CloseupController({
  active,
  targetPosition,
  cameraOffset = DEFAULT_CAMERA_OFFSET,
  lookAtOffset = DEFAULT_LOOK_OFFSET,
  lerpFactor = DEFAULT_LERP,
  onReady,
}: CloseupControllerProps) {
  const { camera } = useThree();

  const isActiveRef = useRef(false);
  const finishedRef = useRef(false);

  // 진입 시점에 저장하는 원래 카메라 상태
  const savedPosRef = useRef(new THREE.Vector3());
  const savedLookRef = useRef(new THREE.Vector3());
  const hasSavedRef = useRef(false);

  // 작업용
  const tmpTargetPos = useRef(new THREE.Vector3()).current;
  const tmpLookPos = useRef(new THREE.Vector3()).current;
  const tmpForward = useRef(new THREE.Vector3()).current;
  const tmpDesired = useRef(new THREE.Vector3()).current;

  useFrame(() => {
    // 진입 시점 1회: 원래 카메라 상태 저장
    if (active && !isActiveRef.current) {
      savedPosRef.current.copy(camera.position);

      // 현재 카메라가 보는 방향 저장 (현재 위치 + 5단위 앞)
      camera.getWorldDirection(tmpForward);
      savedLookRef.current.copy(camera.position).add(tmpForward.multiplyScalar(5));

      isActiveRef.current = true;
      finishedRef.current = false;
      hasSavedRef.current = true;
    }

    // 종료 시점
    if (!active && isActiveRef.current) {
      isActiveRef.current = false;
      finishedRef.current = false;
      onReady?.(false);
      // hasSavedRef는 그대로 둠 (복귀 lerp에서 사용)
    }

    if (active && targetPosition) {
      // 클로즈업 lerp
      tmpTargetPos.copy(targetPosition).add(new THREE.Vector3(...cameraOffset));
      tmpLookPos.copy(targetPosition).add(new THREE.Vector3(...lookAtOffset));

      camera.position.lerp(tmpTargetPos, lerpFactor);

      // 카메라 방향 lerp — position보다 빠르게 회전해서 항상 목표를 보도록
      camera.getWorldDirection(tmpForward);
      tmpDesired.copy(tmpLookPos).sub(camera.position).normalize();
      tmpForward.lerp(tmpDesired, Math.min(lerpFactor * 2, 1));
      camera.lookAt(camera.position.clone().add(tmpForward));

      // 도달 체크: 위치 + 회전 모두 수렴 확인
      if (!finishedRef.current) {
        const posClose = camera.position.distanceTo(tmpTargetPos) < 0.005;
        camera.getWorldDirection(tmpForward);
        const angleClose = tmpForward.angleTo(tmpDesired) < 0.01;
        if (posClose && angleClose) {
          camera.position.copy(tmpTargetPos);
          camera.lookAt(tmpLookPos);
          finishedRef.current = true;
          onReady?.(true);
        }
      }
    }
    // 복귀 lerp는 CameraFollow가 처리하도록 위임
    // (CameraFollow의 isTransitioning 재활성화로 자연스럽게 복귀)
  });

  return null;
}
