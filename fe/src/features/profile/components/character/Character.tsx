// src/features/profile/Character.tsx
import { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';
import useKeyboard from '../../../../hooks/useKeyboard';
import { SPEED, ROTATION_SPEED } from '../../../../constants/constants';
import { useStarInteractionStore } from '../../stores/starInteractionStore';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import { useComputerInteractionStore } from '../../stores/computerInteractionStore';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import { useGridWalkInteractionStore } from '../../stores/gridWalkInteractionStore';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';
import { checkCollision } from '../../stores/collisionStore';

const CHARACTER_COLLISION_RADIUS = 0.25;
interface CharacterProps {
  initialPosition?: [number, number, number];
  positionRef?: React.RefObject<THREE.Group | null>;
}

const direction = new THREE.Vector3();
const yAxis = new THREE.Vector3(0, 1, 0);
const VALID_ANIMATIONS = ['idle', 'walk', 'gone'];

export default function Character({ initialPosition = [0, 0, 0], positionRef }: CharacterProps) {
  const outerGroup = useRef<THREE.Group>(null);
  const innerGroup = useRef<THREE.Group>(null);
  const keys = useKeyboard();

  const { scene, animations } = useGLTF('/models/profile/astronaut.glb');
  const clonedScene = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const opacityRef = useRef(1);

  const clips = useMemo(() => {
    return animations
      .filter((clip) => VALID_ANIMATIONS.includes(clip.name))
      .map((clip) => {
        const cloned = clip.clone();
        cloned.tracks = cloned.tracks.filter((track) => !track.name.endsWith('.position'));
        return cloned;
      });
  }, [animations]);

  const { actions } = useAnimations(clips, innerGroup);

  const isGone = useRef(false);
  const currentAnim = useRef('idle');
  useEffect(() => {
    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat) return;

      mat.roughness = 0.1;

      if (mat.map) {
        mat.emissiveMap = mat.map;
        mat.emissive = new THREE.Color(0xffffff);
        mat.emissiveIntensity = 0.25;
      }

      // 렌더링 도중 셰이더 재컴파일 렉을 방지하기 위해 초기부터 투명도 활성화
      mat.transparent = true;
      mat.needsUpdate = true;
    });
  }, [clonedScene]);

  useEffect(() => {
    if (positionRef) positionRef.current = outerGroup.current;
  }, [positionRef]);

  useEffect(() => {
    if (!actions.idle) return;
    // 첫 로딩 시 T-포즈(Bind Pose)가 노출되는 것을 방지하기 위해 fadeIn 없이 즉시 재생합니다.
    actions.idle.reset().play();
    return () => {
      actions.idle?.fadeOut(0.2);
    };
  }, [actions]);

  useEffect(() => {
    if (!actions.gone) return;

    const onFinish = () => {
      isGone.current = false;
      currentAnim.current = 'idle';
      actions.gone?.fadeOut(0.2);
      actions.idle?.reset().fadeIn(0.2).play();
    };

    actions.gone.getMixer().addEventListener('finished', onFinish);
    return () => {
      actions.gone?.getMixer().removeEventListener('finished', onFinish);
    };
  }, [actions]);

  useFrame((_, delta) => {
    const starMode = useStarInteractionStore.getState().mode;
    const repoListMode = useRepoListInteractionStore.getState().mode;
    const computerMode = useComputerInteractionStore.getState().mode;
    const kioskMode = useKioskInteractionStore.getState().mode;
    const walkMode = useGridWalkInteractionStore.getState().mode;
    const telescopeMode = useTelescopeInteractionStore.getState().mode;

    const isAnyCloseup =
      starMode === 'closeup' ||
      repoListMode === 'closeup' ||
      computerMode === 'closeup' ||
      kioskMode === 'closeup' ||
      walkMode === 'walking' ||
      walkMode === 'transitioning' ||
      telescopeMode === 'transitioning';

    const target = isAnyCloseup ? 0 : 1;
    opacityRef.current = THREE.MathUtils.lerp(opacityRef.current, target, delta * 5);

    clonedScene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;

      mat.opacity = opacityRef.current;

      // 발광(emissive) 효과도 투명도에 비례해서 같이 줄여줌
      if (mat.emissive) {
        mat.emissiveIntensity = 0.25 * opacityRef.current;
      }
    });

    if (isAnyCloseup) return;
    if (!outerGroup.current) return;

    const { forward, backward, left, right, space } = keys.current;

    if (space && !isGone.current) {
      const prev = actions[currentAnim.current];
      if (prev) prev.fadeOut(0.2);

      actions.gone?.reset().fadeIn(0.2).setLoop(THREE.LoopOnce, 1).play();

      if (actions.gone) actions.gone.clampWhenFinished = true;

      isGone.current = true;
      currentAnim.current = 'gone';
      return;
    }

    if (isGone.current) return;

    const moving = forward || backward || left || right;
    const targetAnim = moving ? 'walk' : 'idle';

    if (currentAnim.current !== targetAnim) {
      const prev = actions[currentAnim.current];
      const next = actions[targetAnim];
      if (prev && next) {
        prev.fadeOut(0.2);
        next.reset().fadeIn(0.2).play();
      }
      currentAnim.current = targetAnim;
    }

    if (moving) {
      direction.set(0, 0, 0);
      if (forward) direction.z -= 1;
      if (backward) direction.z += 1;
      if (left) direction.x -= 1;
      if (right) direction.x += 1;
      direction.normalize().applyAxisAngle(yAxis, Math.PI / 4);

      const dx = direction.x * SPEED * delta;
      const dz = direction.z * SPEED * delta;
      const curX = outerGroup.current.position.x;
      const curZ = outerGroup.current.position.z;

      // slide along wall: x축, z축 따로 검사해서 막힌 축만 무효화
      const nextX = curX + dx;
      if (!checkCollision(nextX, curZ, CHARACTER_COLLISION_RADIUS)) {
        outerGroup.current.position.x = nextX;
      }

      const nextZ = curZ + dz;
      if (!checkCollision(outerGroup.current.position.x, nextZ, CHARACTER_COLLISION_RADIUS)) {
        outerGroup.current.position.z = nextZ;
      }

      // 회전은 입력 방향 기준 — 막혀도 캐릭터는 그쪽 보고 있음 (자연스러움)
      const targetY = Math.atan2(direction.x, direction.z);
      let diff = targetY - outerGroup.current.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      outerGroup.current.rotation.y += diff * (1 - Math.exp(-ROTATION_SPEED * delta));
    }
  });
  return (
    <group ref={outerGroup} position={initialPosition}>
      <ambientLight intensity={0.3} />
      <hemisphereLight args={['#ffffff', '#404060', 0.4]} />
      <group ref={innerGroup} scale={0.5} dispose={null}>
        <primitive object={clonedScene} />
      </group>
    </group>
  );
}

useGLTF.preload('/models/profile/astronaut.glb');

