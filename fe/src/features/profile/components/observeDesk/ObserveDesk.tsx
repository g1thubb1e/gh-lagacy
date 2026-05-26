// src/features/profile/components/observe-desk/ObserveDesk.tsx
import { useMemo, useEffect, useRef } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';
import { useOutlineStore } from '../../stores/outlineStore';
import HitboxZone from '../star/HitboxZone';
import CollisionBox from '../CollisionBox';
import TelescopeLabel from './TelescopeLabel';
import { useFrame } from '@react-three/fiber';
import { SkeletonUtils } from 'three-stdlib';

useGLTF.preload('/models/profile/observeDesk/table.glb');
useGLTF.preload('/models/profile/observeDesk/books.glb');
useGLTF.preload('/models/profile/observeDesk/lantern.glb');
useGLTF.preload('/models/profile/observeDesk/orrery.glb');
useGLTF.preload('/models/profile/observeDesk/galax_tea.glb');
useGLTF.preload('/models/profile/observeDesk/telescope.glb');

type Centerpiece = 'orrery' | 'galax_tea';

const DESK_ROT_Y = 0.8;
const DESK_SCALE = 1;

const COLLISION_SIZE: [number, number, number] = [2.15, 1.5, 1.2];
const COLLISION_ROT_Y = 0.80;

const ORRERY_POS: [number, number, number] = [-0.02, 0.91, 0.4];
const ORRERY_ROT_Y = 0;
const ORRERY_SCALE = 3.69;

const GALAX_TEA_POS: [number, number, number] = [-0.02, 1.49, 0.4];
const GALAX_TEA_SCALE = 0.001;

const TELESCOPE_POS: [number, number, number] = [1.44, 0.96, 0.34];
const TELESCOPE_ROT_Y = -2.25;
const TELESCOPE_SCALE = 0.105;

const TELESCOPE_ZONE_POS: [number, number, number] = [0, 0.5, 0.8];
const TELESCOPE_ZONE_SIZE: [number, number, number] = [2, 1.5, 2.1];

const BOOKS_POS: [number, number, number] = [-0.68, 0.99, -0.24];
const BOOKS_ROT_Y = 1.25;
const BOOKS_SCALE = 0.1;

interface ObserveDeskProps {
  position?: [number, number, number];
  centerpiece?: Centerpiece;
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

export default function ObserveDesk({
  position = [-4, 0, -3.9],
  centerpiece = 'orrery',
  characterRef,
}: ObserveDeskProps) {
  return (
    <>
      <group position={position} rotation={[0, DESK_ROT_Y, 0]} scale={DESK_SCALE}>
        <Table />
        <Books />
        {centerpiece === 'orrery' ? <Orrery /> : null}
        <GalaxTea />
        <Telescope characterRef={characterRef} />
      </group>
      <CollisionBox
        position={position}
        size={COLLISION_SIZE}
        rotation={[0, COLLISION_ROT_Y, 0]}
      />
    </>
  );
}

/* ----------------------------- 공통 헬퍼 ----------------------------- */

interface DeskItemProps {
  url: string;
  pos?: [number, number, number];
  rotY?: number;
  scale?: number;
  materialFix?: 'opaque' | 'alphaTest' | 'transparent';
  highlightRef?: React.RefObject<THREE.Object3D | null>;
  children?: React.ReactNode;
}

function DeskItem({
  url,
  pos = [0, 0, 0],
  rotY = 0,
  scale = 1,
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

  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      <primitive object={cloned} />
      {children}
    </group>
  );
}

/* ----------------------------- 개별 모델 ----------------------------- */

function Table() {
  return <DeskItem url="/models/profile/observeDesk/table.glb" pos={[0, 0, 0]} scale={1} />;
}

function Books() {
  return (
    <DeskItem
      url="/models/profile/observeDesk/books.glb"
      pos={BOOKS_POS}
      rotY={BOOKS_ROT_Y}
      scale={BOOKS_SCALE}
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

  useEffect(() => {
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mat = mesh.material as THREE.Material;
      mat.transparent = false;
      mat.depthWrite = true;
    });
  }, [cloned]);

  useEffect(() => {
    setOrreryRef(groupRef.current);
    return () => setOrreryRef(null);
  }, [setOrreryRef]);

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

  return (
    <group ref={groupRef} position={ORRERY_POS} rotation={[0, ORRERY_ROT_Y, 0]} scale={ORRERY_SCALE}>
      <primitive object={cloned} />
    </group>
  );
}

function GalaxTea() {
  return (
    <DeskItem
      url="/models/profile/observeDesk/galax_tea.glb"
      pos={GALAX_TEA_POS}
      scale={GALAX_TEA_SCALE}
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

  const { scene } = useGLTF('/models/profile/observeDesk/telescope.glb');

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

  return (
    <>
      <group position={TELESCOPE_POS} rotation={[0, TELESCOPE_ROT_Y, 0]} scale={TELESCOPE_SCALE}>
        <primitive object={cloned} />
        <TelescopeLabel position={[1.1, 10.3, 6.0]} showPressE={mode === 'inZone' || mode === 'confirming'} />
      </group>

      {characterRef && (
        <HitboxZone
          position={TELESCOPE_ZONE_POS}
          size={TELESCOPE_ZONE_SIZE}
          characterRef={characterRef}
          onEnter={enterZone}
          onExit={exitZone}
        />
      )}
    </>
  );
}
