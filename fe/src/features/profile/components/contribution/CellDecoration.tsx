import { useRef, useMemo, useEffect, Suspense } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { folder } from 'leva';
import { CELL_SIZE } from '../../../../constants/constants';
import { useDevControls } from '../../../../hooks/useDevControls';
import {
  getDecorationsForCell,
  getRotationForCell,
  DECORATION_PRELOAD_PATHS,
  MESH_META,
  type MeshScales,
  pickBearCells,
  DECORATION_PROBABILITIES,
  setUserSeed,
} from './decorationMap';
import { useMyProfile } from '../../hooks/useProfile';
import { toast } from 'sonner';
import { unlock as unlockAchievement, ACHIEVEMENTS } from '../../../../utils/archievements';

// multi-mesh GLB: InstancedMesh 대신 scene 전체를 primitive clone 방식으로 렌더링
const MULTI_MESH_PATHS = new Set<string>([
  '/models/profile/streak/character_bear.gltf',
  '/models/profile/streak/tile-tree-quad.glb',
  '/models/profile/streak/detail_forest.glb',
  '/models/profile/streak/tree_forest.glb',
]);

// 겨울 tint를 적용할 식물 계열 파일
const WINTER_TINT_FILES = new Set([
  'grass.glb',
  'plant.glb',
  'plantA_forest.glb',
  'plantB_forest.glb',
  'flowers.glb',
  'flowers-tall.glb',
]);

const HIGHLIGHT_PATH = '/models/profile/streak/mushroom_potion.glb';

DECORATION_PRELOAD_PATHS.forEach((path) => useGLTF.preload(path));
MULTI_MESH_PATHS.forEach((path) => useGLTF.preload(path));
useGLTF.preload(HIGHLIGHT_PATH);

function HighlightDecorationInstance({
  path,
  position,
  scale,
  yOffset = 0.02,
}: {
  path: string;
  position: [number, number, number];
  scale: number;
  yOffset?: number;
}) {
  const { scene } = useGLTF(path);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((mat) => {
          const standardMat = mat as THREE.MeshStandardMaterial;
          if (standardMat.emissive) {
            standardMat.emissive.set('#9400d3');
            standardMat.emissiveIntensity = 1.8;
            standardMat.needsUpdate = true;
          }
        });
      }
    });
  }, [cloned]);

  return (
    <group ref={groupRef} position={[position[0], position[1] + yOffset, position[2]]}>
      <primitive object={cloned} scale={scale} />
    </group>
  );
}

interface InstanceData {
  position: [number, number, number];
  rotation: number;
  scale: number;
}

// One InstancedMesh per GLB — uses the first mesh found in the scene
function DecorationGroup({ path, instances, isWinter = false }: { path: string; instances: InstanceData[]; isWinter?: boolean }) {
  const { scene } = useGLTF(path);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const firstMesh = useMemo<THREE.Mesh | null>(() => {
    let found: THREE.Mesh | null = null;
    scene.traverse((obj) => {
      if (!found && (obj as THREE.Mesh).isMesh) found = obj as THREE.Mesh;
    });
    return found;
  }, [scene]);

  useEffect(() => {
    if (!meshRef.current || !firstMesh || instances.length === 0) return;
    const matrix = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);

    instances.forEach(({ position, rotation, scale }, i) => {
      pos.set(...position);
      quat.setFromAxisAngle(yAxis, rotation);
      scl.setScalar(scale);
      matrix.compose(pos, quat, scl);
      meshRef.current!.setMatrixAt(i, matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [instances, firstMesh]);

  const mat = useMemo(() => {
    if (!firstMesh) return null;
    return Array.isArray(firstMesh.material) ? firstMesh.material[0] : firstMesh.material;
  }, [firstMesh]);

  // 겨울 tint: WINTER_TINT_FILES에 해당하는 식물 계열에만 흰청색 tint 적용
  const winterMat = useMemo(() => {
    if (!mat || !isWinter || !WINTER_TINT_FILES.has(path.split('/').pop() ?? '')) return mat;
    const cloned = (mat as THREE.MeshStandardMaterial).clone();
    cloned.color.set('#dde8f0');    // 흰청색 — 눈 덮인 식물
    cloned.emissive.set('#ffffff'); // 은은한 청색 발광
    cloned.emissiveIntensity = 0.15;
    return cloned;
  }, [mat, isWinter, path]);

  // winterMat이 clone된 경우 unmount 시 dispose
  useEffect(() => {
    return () => {
      if (winterMat && winterMat !== mat) {
        (winterMat as THREE.MeshStandardMaterial).dispose();
      }
    };
  }, [winterMat, mat]);

  if (!firstMesh || !winterMat || instances.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[firstMesh.geometry, winterMat, instances.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
}

// multi-mesh GLB용: scene 전체를 clone하여 개별 primitive로 렌더링
function MultiMeshInstance({
  scene,
  position,
  rotation,
  scale,
}: {
  scene: THREE.Group;
  position: [number, number, number];
  rotation: number;
  scale: number;
}) {
  const cloned = useMemo(() => scene.clone(true), [scene]);
  return <primitive object={cloned} position={position} rotation={[0, rotation, 0]} scale={scale} />;
}

function MultiMeshGroup({ path, instances }: { path: string; instances: InstanceData[] }) {
  const { scene } = useGLTF(path);
  return (
    <>
      {instances.map((inst, i) => (
        <MultiMeshInstance key={i} scene={scene} {...inst} />
      ))}
    </>
  );
}

interface CellDecorationProps {
  dataMatrix: number[][];
  startX: number;
  startZ: number;
  cellTopY: number;
  isWinter?: boolean;
  highlightCell?: {
    row: number;
    col: number;
    decorationFile: string;
    scale?: number;
    yOffset?: number;
  } | null;
}

const s = (file: string) => ({ value: MESH_META[file]?.scale ?? 0.1, min: 0.01, max: 0.3, step: 0.005 });

export default function CellDecoration({
  dataMatrix,
  startX,
  startZ,
  cellTopY,
  isWinter = false,
  highlightCell,
}: CellDecorationProps) {
  const meshScales = useDevControls('CellDecoration', {
    '식물 (Plants)': folder(
      {
        grass: s('grass.glb'),
        plant: s('plant.glb'),
        plantA: s('plantA_forest.glb'),
        plantB: s('plantB_forest.glb'),
        flowers: s('flowers.glb'),
        flowersTall: s('flowers-tall.glb'),
      },
      { collapsed: true },
    ),
    '덤불 (Bushes)': folder(
      {
        detailRocksLarge: s('detail-rocks-large.glb'), // 덤불로 재분류
      },
      { collapsed: true },
    ),
    '돌 (Rocks)': folder(
      {
        rocks: s('rocks.glb'),
        stones: s('stones.glb'),
        rocksA: s('rocksA_forest.glb'),
        rocksB: s('rocksB_forest.glb'),
      },
      { collapsed: true },
    ),
    '흙/크리스탈 (Terrain)': folder(
      {
        detailDirtLarge: s('detail-dirt-large.glb'),
        detailCrystalLarge: s('detail-crystal-large.glb'),
        // detailDirt 제거
      },
      { collapsed: true },
    ),
    '나무 (Trees)': folder(
      {
        tree: s('tree.glb'),
        treePine: s('tree-pine.glb'),
        treePineSmall: s('tree-pine-small.glb'),
        detailTree: s('detail-tree.glb'),
        treeForest: s('tree_forest.glb'),
        detailForest: s('detail_forest.glb'),
      },
      { collapsed: true },
    ),
    '특수 (Special)': folder(
      {
        tileTreeQuad: s('tile-tree-quad.glb'),
        bear: s('character_bear.gltf'),
      },
      { collapsed: true },
    ),
  }) as unknown as MeshScales;

  const { data: profile } = useMyProfile();

  useEffect(() => {
    setUserSeed(profile?.username);
  }, [profile?.username]);

  const bearCells = useMemo(() => {
    const rows = dataMatrix.length;
    const cols = dataMatrix[0]?.length ?? 0;
    return pickBearCells(rows, cols, DECORATION_PROBABILITIES.globalBearRate);
  }, [dataMatrix.length, dataMatrix[0]?.length]);
  useEffect(() => {
    if (bearCells.size === 0) return;
    const wasUnlocked = unlockAchievement('bear');
    if (!wasUnlocked) return;
    const def = ACHIEVEMENTS.find((a) => a.id === 'bear');
    if (!def) return;

    toast.custom(
      () => (
        <div
          className="relative flex items-start gap-3 px-4 py-3 min-w-[280px] max-w-[340px]"
          style={{
            background: 'rgba(20, 8, 18, 0.92)',
            border: '1px solid rgba(255, 0, 170, 0.55)',
            boxShadow:
              '0 0 12px rgba(255, 0, 170, 0.35), inset 0 0 8px rgba(255, 0, 170, 0.08)',
            backdropFilter: 'blur(6px)',
          }}
        >
          <span
            className="font-pixel-emoji-color text-[32px] leading-none shrink-0"
            style={{ textShadow: '0 0 8px rgba(255, 0, 170, 0.6)' }}
            aria-hidden
          >
            🐻
          </span>
          <div className="flex flex-col gap-1 min-w-0">
            <div className="font-pixel text-[9px] text-magenta-neon/70 tracking-wider">
              // ACHIEVEMENT UNLOCKED
            </div>
            <div
              className="font-pixel-lg text-[14px] leading-tight"
              style={{
                color: 'var(--color-magenta-neon)',
                textShadow: '0 0 6px rgba(255, 0, 170, 0.5)',
              }}
            >
              {def.title}
            </div>
            <div className="font-mono-code text-[11px] text-space-text/80 leading-snug">
              {def.desc}
            </div>
          </div>
        </div>
      ),
      {
        duration: 5000,
        style: { marginRight: '40px' },
      },
    );
  }, [bearCells]);
  const groupedByPath = useMemo(() => {
    const groups = new Map<string, InstanceData[]>();

    dataMatrix.forEach((row, zIndex) => {
      row.forEach((level, xIndex) => {
        const isHighlight = highlightCell && highlightCell.row === zIndex && highlightCell.col === xIndex;
        const highlight = isHighlight
          ? { decorationFile: highlightCell.decorationFile, scale: highlightCell.scale }
          : null;

        const choices = getDecorationsForCell(xIndex, zIndex, level, isWinter, meshScales, bearCells, highlight);
        const rotation = getRotationForCell(xIndex, zIndex, level);

        choices.forEach((choice) => {
          const worldX = startX + xIndex * CELL_SIZE + choice.localOffset.x;
          const worldZ = startZ + zIndex * CELL_SIZE + choice.localOffset.z;
          const worldY = cellTopY + choice.yOffset;

          const entry = groups.get(choice.path) ?? [];
          entry.push({ position: [worldX, worldY, worldZ], rotation, scale: choice.scale });
          groups.set(choice.path, entry);
        });
      });
    });

    return groups;
  }, [dataMatrix, startX, startZ, cellTopY, isWinter, meshScales, bearCells, profile?.username, highlightCell]);

  const multiMeshEntries: Array<[string, InstanceData[]]> = [];
  const regularEntries: Array<[string, InstanceData[]]> = [];
  const highlightInstances = groupedByPath.get(HIGHLIGHT_PATH) ?? [];

  for (const [path, instances] of groupedByPath.entries()) {
    if (path === HIGHLIGHT_PATH) {
      continue;
    }
    if (MULTI_MESH_PATHS.has(path)) {
      multiMeshEntries.push([path, instances]);
    } else {
      regularEntries.push([path, instances]);
    }
  }

  return (
    <group>
      {regularEntries.map(([path, instances]) => (
        <Suspense key={path} fallback={null}>
          <DecorationGroup path={path} instances={instances} isWinter={isWinter} />
        </Suspense>
      ))}
      {multiMeshEntries.map(([path, instances]) => (
        <Suspense key={path} fallback={null}>
          <MultiMeshGroup path={path} instances={instances} />
        </Suspense>
      ))}
      {highlightInstances.map((inst, i) => (
        <Suspense key={`highlight-${i}`} fallback={null}>
          <HighlightDecorationInstance
            path={HIGHLIGHT_PATH}
            position={inst.position}
            scale={inst.scale}
            yOffset={highlightCell?.yOffset}
          />
        </Suspense>
      ))}
    </group>
  );
}
