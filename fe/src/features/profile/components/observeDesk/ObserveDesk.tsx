// src/features/profile/components/observe-desk/ObserveDesk.tsx
import { useMemo, useEffect, useRef } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';
import { useOutlineStore } from '../../stores/outlineStore';
import HitboxZone from '../star/HitboxZone';
import CollisionBox from '../CollisionBox';
import TelescopeLabel from './TelescopeLabel';
import { useFrame } from '@react-three/fiber';
import { SkeletonUtils } from 'three-stdlib';

// 모델 프리로드
useGLTF.preload('/models/profile/observeDesk/table.glb');
useGLTF.preload('/models/profile/observeDesk/books.glb');
useGLTF.preload('/models/profile/observeDesk/lantern.glb');
useGLTF.preload('/models/profile/observeDesk/orrery.glb');
useGLTF.preload('/models/profile/observeDesk/galax_tea.glb');
useGLTF.preload('/models/profile/observeDesk/telescope.glb');

type Centerpiece = 'orrery' | 'galax_tea';

interface ObserveDeskProps {
  /** 책상 전체의 월드 위치 (그룹 origin) */
  position?: [number, number, number];
  /** 가운데에 놓을 오브젝트 — 'orrery' 또는 'galax_tea' */
  centerpiece?: Centerpiece;
  /** 캐릭터 ref — 망원경 트리거 존 충돌 판정용 */
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

/**
 * 망원경 책상 (observeDesk)
 *
 * 사진 기준 좌→우 배치:
 *   books → lantern → orrery(또는 galax_tea) → telescope (진입점)
 *
 * - 모든 모델 위치/회전/스케일은 Leva(useDevControls)로 실시간 조정 가능.
 *   VITE_USE_LEVA=true 환경에서만 패널이 보입니다.
 * - characterRef를 넘기면 망원경 주변에 HitboxZone이 생성되어
 *   캐릭터 진입 시 telescopeInteractionStore가 'inZone'으로 전환됩니다.
 */
export default function ObserveDesk({
  position = [-4, 0, -3.9],
  centerpiece = 'orrery',
  characterRef,
}: ObserveDeskProps) {
  const desk = useDevControls('ObserveDesk', {
    posX: { value: position[0], min: -10, max: 10, step: 0.01 },
    posY: { value: position[1], min: -2, max: 5, step: 0.01 },
    posZ: { value: position[2], min: -10, max: 10, step: 0.01 },
    rotY: { value: 0.8, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: 1, min: 0.1, max: 5, step: 0.01 },
  });

  const collisionDev = useDevControls('ObserveDesk Collision', {
    sizeX: { value: 2.15, min: 0.1, max: 5, step: 0.05 },
    sizeY: { value: 1.5, min: 0.1, max: 5, step: 0.05 },
    sizeZ: { value: 1.2, min: 0.1, max: 5, step: 0.05 },
    offsetX: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetY: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetZ: { value: 0, min: -2, max: 2, step: 0.05 },
    rotY: { value: 0.80, min: -Math.PI, max: Math.PI, step: 0.01 },
    debug: { value: true },
  });

  return (
    <>
      <group position={[desk.posX, desk.posY, desk.posZ]} rotation={[0, desk.rotY, 0]} scale={desk.scale}>
        <Table />
        <Books />
        {centerpiece === 'orrery' ? <Orrery /> : null}
        <GalaxTea />
        <Telescope characterRef={characterRef} />
      </group>
      <CollisionBox
        position={[
          desk.posX + collisionDev.offsetX,
          desk.posY + collisionDev.offsetY,
          desk.posZ + collisionDev.offsetZ,
        ]}
        size={[collisionDev.sizeX, collisionDev.sizeY, collisionDev.sizeZ]}
        rotation={[0, collisionDev.rotY, 0]}
        debug={collisionDev.debug}
      />
    </>
  );
}

/* ----------------------------- 공통 헬퍼 ----------------------------- */

interface DeskItemProps {
  name: string;
  url: string;
  defaultPos?: [number, number, number];
  defaultRotY?: number;
  defaultScale?: number;
  materialFix?: 'opaque' | 'alphaTest' | 'transparent';
  /** 글로우 Outline 연결용 — clone된 scene을 ref에 할당 */
  highlightRef?: React.RefObject<THREE.Object3D | null>;
  /** primitive 외에 추가로 그룹 안에 렌더할 자식 (라벨/존 등) */
  children?: React.ReactNode;
}

function DeskItem({
  name,
  url,
  defaultPos = [0, 0, 0],
  defaultRotY = 0,
  defaultScale = 1,
  materialFix,
  highlightRef,
  children,
}: DeskItemProps) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    if (materialFix) {
      c.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.Material;
        if (materialFix === 'opaque') {
          mat.transparent = false;
          mat.depthWrite = true;
        } else if (materialFix === 'alphaTest') {
          mat.transparent = false;
          mat.alphaTest = 0.5;
          mat.depthWrite = true;
        }
      });
    }
    return c;
  }, [scene, materialFix]);

  useEffect(() => {
    if (highlightRef) highlightRef.current = cloned;
  }, [cloned, highlightRef]);

  const dev = useDevControls(`ObserveDesk:${name}`, {
    posX: { value: defaultPos[0], min: -10, max: 5, step: 0.02 },
    posY: { value: defaultPos[1], min: -2, max: 5, step: 0.02 },
    posZ: { value: defaultPos[2], min: -5, max: 5, step: 0.02 },
    rotY: { value: defaultRotY, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: defaultScale, min: 0.001, max: 5, step: 0.001 },
  });

  return (
    <group position={[dev.posX, dev.posY, dev.posZ]} rotation={[0, dev.rotY, 0]} scale={dev.scale}>
      <primitive object={cloned} />
      {children}
    </group>
  );
}

/* ----------------------------- 개별 모델 ----------------------------- */

function Table() {
  return <DeskItem name="Table" url="/models/profile/observeDesk/table.glb" defaultPos={[0, 0, 0]} defaultScale={1} />;
}

function Books() {
  return (
    <DeskItem
      name="Books"
      url="/models/profile/observeDesk/books.glb"
      defaultPos={[-0.68, 0.99, -0.24]}
      defaultRotY={1.25}
      defaultScale={0.1}
    />
  );
}

function Orrery() {
  const groupRef = useRef<THREE.Group>(null);
  const setOrreryRef = useTelescopeInteractionStore((s) => s.setOrreryRef);
  const transitionPhase = useTelescopeInteractionStore((s) => s.transitionPhase);

  const { scene, animations } = useGLTF('/models/profile/observeDesk/orrery.glb');
  const cloned = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const { actions, mixer } = useAnimations(animations, cloned);

  // 머티리얼 opaque 보정
  useEffect(() => {
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material;
      mat.transparent = false;
      mat.depthWrite = true;
    });
  }, [cloned]);

  // 마운트 시 ref를 store에 전달, 언마운트 시 정리
  useEffect(() => {
    setOrreryRef(groupRef.current);
    return () => setOrreryRef(null);
  }, [setOrreryRef]);

  // 핑퐁 재생 (기존 그대로)
  useEffect(() => {
    const names = Object.keys(actions);
    names.forEach((name) => {
      const action = actions[name];
      if (!action) return;
      action.reset();
      action.setLoop(THREE.LoopPingPong, Infinity);
      action.clampWhenFinished = false;
      action.play();
    });
    return () => {
      names.forEach((name) => actions[name]?.stop());
    };
  }, [actions]);

  useFrame(() => {
    const speed =
      transitionPhase === 'zooming' ? 6 :
        transitionPhase === 'focusing' ? 2.5 :
          0.4;
    mixer.timeScale = speed;
  });

  const dev = useDevControls('ObserveDesk:Orrery', {
    posX: { value: -0.02, min: -10, max: 5, step: 0.02 },
    posY: { value: 0.91, min: -2, max: 5, step: 0.02 },
    posZ: { value: 0.4, min: -5, max: 5, step: 0.02 },
    rotY: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: 3.69, min: 0.001, max: 5, step: 0.001 },
  });

  return (
    <group
      ref={groupRef}
      position={[dev.posX, dev.posY, dev.posZ]}
      rotation={[0, dev.rotY, 0]}
      scale={dev.scale}
    >
      <primitive object={cloned} />
    </group>
  );
}


function GalaxTea() {
  return (
    <DeskItem
      name="GalaxTea"
      url="/models/profile/observeDesk/galax_tea.glb"
      defaultPos={[-0.02, 1.49, 0.4]}
      defaultScale={0.001}
    />
  );
}

interface TelescopeProps {
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

// Telescope 컴포넌트 전체 교체
function Telescope({ characterRef }: TelescopeProps) {
  const mode = useTelescopeInteractionStore((s) => s.mode);
  const enterZone = useTelescopeInteractionStore((s) => s.enterZone);
  const exitZone = useTelescopeInteractionStore((s) => s.exitZone);

  const handleEnter = () => {
    enterZone();
  };
  const handleExit = () => {
    exitZone();
  };

  const { scene } = useGLTF('/models/profile/observeDesk/telescope.glb');

  // ObserveDesk.tsx Telescope 컴포넌트의 useMemo 안에 추가
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        const m = mesh.material.clone() as THREE.MeshStandardMaterial;
        m.roughness = 1.0;
        m.metalness = 0.0;
        mesh.material = m;
      }
    });
    return c;
  }, [scene]);

  // Outline 적용을 위해 mesh 리스트 수집 및 zone 상태에 따라 outlineStore 업데이트
  const setSelectedMeshes = useOutlineStore((s) => s.setSelectedMeshes);
  const clearSelection = useOutlineStore((s) => s.clearSelection);
  const myMeshesRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    const meshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) meshes.push(mesh);
    });
    myMeshesRef.current = meshes;
  }, [cloned]);

  useEffect(() => {
    if (mode === 'inZone') {
      setSelectedMeshes(myMeshesRef.current);
    } else {
      const current = useOutlineStore.getState().selectedMeshes;
      if (current === myMeshesRef.current) {
        clearSelection();
      }
    }
  }, [mode, setSelectedMeshes, clearSelection]);

  const dev = useDevControls('ObserveDesk:Telescope', {
    posX: { value: 1.44, min: -10, max: 5, step: 0.02 },
    posY: { value: 0.96, min: -2, max: 5, step: 0.02 },
    posZ: { value: 0.34, min: -5, max: 5, step: 0.02 },
    rotY: { value: -2.25, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: 0.105, min: 0.001, max: 5, step: 0.001 },
  });

  const zone = useDevControls('Telescope:Zone', {
    posX: { value: 0, min: -3, max: 3, step: 0.1 },
    posY: { value: 0.5, min: 0, max: 3, step: 0.1 },
    posZ: { value: 0.8, min: -3, max: 3, step: 0.1 },
    sizeX: { value: 2, min: 0.5, max: 5, step: 0.1 },
    sizeY: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    sizeZ: { value: 2.1, min: 0.5, max: 5, step: 0.1 },
    debug: { value: false },
  });

  return (
    <>
      <group position={[dev.posX, dev.posY, dev.posZ]} rotation={[0, dev.rotY, 0]} scale={dev.scale}>
        <primitive object={cloned} />
        <TelescopeLabel position={[1.1, 10.3, 6.0]} showPressE={mode === 'inZone' || mode === 'confirming'} />
      </group>

      {characterRef && (
        <HitboxZone
          position={[zone.posX, zone.posY, zone.posZ]}
          size={[zone.sizeX, zone.sizeY, zone.sizeZ]}
          characterRef={characterRef}
          onEnter={handleEnter}
          onExit={handleExit}
          debug={zone.debug}
        />
      )}
    </>
  );
}
