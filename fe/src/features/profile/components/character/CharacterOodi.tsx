// src/features/profile/components/character/CharacterOodi.tsx
import { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import useKeyboard from '../../../../hooks/useKeyboard';
import { SPEED, ROTATION_SPEED } from '../../../../constants/constants';
import { useGridWalkInteractionStore } from '../../stores/gridWalkInteractionStore';
import { cellToWorldPosition, WEEKS, DAYS_PER_WEEK } from '../../utils/contributionMatrix';
import { CELL_SIZE } from '../../../../constants/constants';

interface CharacterOodiProps {
  visible: boolean;
  initialPosition?: [number, number, number];
  offsetX?: number;
  characterRef: React.RefObject<THREE.Group | null>;
}

const direction = new THREE.Vector3();
const yAxis = new THREE.Vector3(0, 1, 0);

export default function CharacterOodi({
  visible,
  initialPosition,
  offsetX = 0,
  characterRef,
}: CharacterOodiProps) {
  const outerGroup = useRef<THREE.Group>(null);
  const innerGroup = useRef<THREE.Group>(null);
  const keys = useKeyboard();

  const { scene, animations } = useGLTF('/models/profile/character-oodi.glb');
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const opacityRef = useRef(0); // 처음엔 보이지 않도록 0으로 시작

  // 'idle', 'walk', 'interact-right' 애니메이션 필터링 및 복제
  const clips = useMemo(() => {
    return animations
      .filter((clip) => ['idle', 'walk', 'interact-right'].includes(clip.name))
      .map((clip) => {
        const cloned = clip.clone();
        cloned.tracks = cloned.tracks.filter((track) => !track.name.endsWith('.position'));
        return cloned;
      });
  }, [animations]);

  const { actions } = useAnimations(clips, innerGroup);
  const currentAnim = useRef('idle');

  // 머티리얼 속성 설정 및 투명도 설정 준비
  useEffect(() => {
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat) return;

      mat.roughness = 0.5; // Oodi 캐릭터에 어울리는 적당한 roughness
      mat.transparent = true;
      mat.needsUpdate = true;
    });
  }, [clonedScene]);

  // 외부 ref 연동
  useEffect(() => {
    if (characterRef) {
      // characterRef의 current가 outerGroup.current를 가리키도록 설정
      (characterRef as any).current = outerGroup.current;
    }
  }, [characterRef]);

  // 기본 애니메이션 플레이
  useEffect(() => {
    if (actions.idle) {
      actions.idle.reset().play();
    }
    return () => {
      actions.idle?.fadeOut(0.2);
    };
  }, [actions]);

  // 최종 위치 설정 (col=20, row=3 기준 기본 포지션 계산)
  const defaultPos = useMemo(() => {
    if (initialPosition) return initialPosition;
    const cellPos = cellToWorldPosition(3, 20, offsetX);
    return [cellPos.x, 0.15, cellPos.z] as [number, number, number];
  }, [initialPosition, offsetX]);

  useFrame((_, delta) => {
    // 1. 투명도 처리 (visible 여부에 따라 opacity lerp)
    const targetOpacity = visible ? 1 : 0;
    opacityRef.current = THREE.MathUtils.lerp(opacityRef.current, targetOpacity, delta * 5);

    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = opacityRef.current;
    });

    // 2. 키 입력 및 이동 처리 (walking 모드에서만 활성화)
    const mode = useGridWalkInteractionStore.getState().mode;
     if (mode !== 'walking') {
      // transitioning (ESC 복귀 중) 이면 작별 애니메이션 재생
      if (mode === 'transitioning' && currentAnim.current !== 'interact-right') {
        const prev = actions[currentAnim.current];
        if (prev) prev.fadeOut(0.2);
        const bye = actions['interact-right'];
        if (bye) {
          bye.reset().fadeIn(0.2).setLoop(THREE.LoopOnce, 1).play();
          bye.clampWhenFinished = true;
        }
        currentAnim.current = 'interact-right';
      } else if (mode === 'idle' && currentAnim.current !== 'idle') {
        // 복귀 완료 후 원래 idle 애니메이션으로 전환
        const prev = actions[currentAnim.current];
        if (prev) prev.fadeOut(0.2);
        if (actions.idle) {
          actions.idle.reset().fadeIn(0.2).play();
        }
        currentAnim.current = 'idle';
      }
      return;
    }

    if (!outerGroup.current) return;

    const { forward, backward, left, right } = keys.current;
    const moving = forward || backward || left || right;
    const targetAnim = moving ? 'walk' : 'idle';

    // 애니메이션 전환 (해당 클립이 존재할 때만 안전하게 실행)
    if (currentAnim.current !== targetAnim) {
      const prev = actions[currentAnim.current];
      const next = actions[targetAnim];
      if (next) {
        if (prev) prev.fadeOut(0.2);
        next.reset().fadeIn(0.2).play();
        currentAnim.current = targetAnim;
      }
    }

    if (moving) {
      direction.set(0, 0, 0);
      if (forward) direction.z -= 1;
      if (backward) direction.z += 1;
      if (left) direction.x -= 1;
      if (right) direction.x += 1;

      // 방향 정규화 (아이소메트릭 보정 제거하여 직관적인 조작 제공)
      direction.normalize();

      // 이동 적용 (그리드 셀 크기를 고려한 감속된 속도 적용)
      const WALK_SPEED = 0.4;
      outerGroup.current.position.x += direction.x * WALK_SPEED * delta;
      outerGroup.current.position.z += direction.z * WALK_SPEED * delta;

      // 그리드 경계 내로 clamp
      const halfWidth = (WEEKS * CELL_SIZE) / 2;
      const halfHeight = (DAYS_PER_WEEK * CELL_SIZE) / 2;
      const xMin = -halfWidth + offsetX;
      const xMax = halfWidth + offsetX;
      const zMin = -halfHeight;
      const zMax = halfHeight;

      outerGroup.current.position.x = THREE.MathUtils.clamp(outerGroup.current.position.x, xMin, xMax);
      outerGroup.current.position.z = THREE.MathUtils.clamp(outerGroup.current.position.z, zMin, zMax);

      // 회전 처리
      const targetY = Math.atan2(direction.x, direction.z);
      let diff = targetY - outerGroup.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      outerGroup.current.rotation.y += diff * (1 - Math.exp(-ROTATION_SPEED * delta));
    }
  });

  return (
    <group ref={outerGroup} position={defaultPos}>
      <group ref={innerGroup} scale={0.06} dispose={null}>
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

useGLTF.preload('/models/profile/character-oodi.glb');
