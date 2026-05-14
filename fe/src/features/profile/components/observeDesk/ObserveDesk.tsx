// src/features/profile/components/observe-desk/ObserveDesk.tsx
import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';
import HitboxZone from '../star/HitboxZone';
import TelescopeLabel from './TelescopeLabel';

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

  return (
    <group position={[desk.posX, desk.posY, desk.posZ]} rotation={[0, desk.rotY, 0]} scale={desk.scale}>
      <Table />
      <Books />
      {centerpiece === 'orrery' ? <Orrery /> : null}
      <GalaxTea />
      <Telescope characterRef={characterRef} />
    </group>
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
  return (
    <DeskItem
      name="Orrery"
      url="/models/profile/observeDesk/orrery.glb"
      defaultPos={[-0.02, 0.91, 0.4]}
      defaultScale={3.69}
      materialFix="opaque"
    />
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

function Telescope({ characterRef }: TelescopeProps) {
  const mode = useTelescopeInteractionStore((s) => s.mode);
  const enterZone = useTelescopeInteractionStore((s) => s.enterZone);
  const exitZone = useTelescopeInteractionStore((s) => s.exitZone);

  // 트리거 존 — 망원경 기준 local 좌표
  const zone = useDevControls('Telescope:Zone', {
    posX: { value: 0, min: -3, max: 3, step: 0.1 },
    posY: { value: 0.5, min: 0, max: 3, step: 0.1 },
    posZ: { value: 0.8, min: -3, max: 3, step: 0.1 },
    sizeX: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    sizeY: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    sizeZ: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    debug: { value: false },
  });

  return (
    <DeskItem
      name="Telescope"
      url="/models/profile/observeDesk/telescope.glb"
      defaultPos={[1.44, 0.96, 0.34]}
      defaultRotY={-2.25}
      defaultScale={0.105}
    >
      {/* 우주 탐사 진입 힌트 */}
      <TelescopeLabel position={[0, 2.2, 0]} showPressE={mode === 'inZone'} />

      {/* 트리거 존 — characterRef가 있을 때만 동작 */}
      {characterRef && (
        <HitboxZone
          position={[zone.posX, zone.posY, zone.posZ]}
          size={[zone.sizeX, zone.sizeY, zone.sizeZ]}
          characterRef={characterRef}
          onEnter={enterZone}
          onExit={exitZone}
          debug={zone.debug}
        />
      )}
    </DeskItem>
  );
}
