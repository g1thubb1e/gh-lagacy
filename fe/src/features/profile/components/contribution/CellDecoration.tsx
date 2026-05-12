import { useRef, useMemo, useEffect, Suspense } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { CELL_SIZE } from '../../../../constants/constants';
import { useDevControls } from '../../../../hooks/useDevControls';
import {
  getDecorationsForCell,
  getRotationForCell,
  DECORATION_PRELOAD_PATHS,
  DEFAULT_LEVEL_SCALES,
} from './decorationMap';

// multi-mesh GLB: InstancedMesh 대신 primitive clone 방식으로 렌더링
const MULTI_MESH_PATHS = new Set<string>([
  '/models/profile/streak/character_bear.gltf',
  '/models/profile/streak/tile-tree-quad.glb',
]);

DECORATION_PRELOAD_PATHS.forEach((path) => useGLTF.preload(path));
MULTI_MESH_PATHS.forEach((path) => useGLTF.preload(path));

interface InstanceData {
  position: [number, number, number];
  rotation: number;
  scale: number;
}

// One InstancedMesh per GLB — uses the first mesh found in the scene
function DecorationGroup({ path, instances }: { path: string; instances: InstanceData[] }) {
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

  if (!firstMesh || instances.length === 0) return null;

  const mat = Array.isArray(firstMesh.material) ? firstMesh.material[0] : firstMesh.material;

  return (
    <instancedMesh
      ref={meshRef}
      args={[firstMesh.geometry, mat, instances.length]}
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
}

export default function CellDecoration({
  dataMatrix,
  startX,
  startZ,
  cellTopY,
  isWinter = false,
}: CellDecorationProps) {
  // Leva 컨트롤 — 레벨별 스케일 튜닝
  const dev = useDevControls('CellDecoration', {
    level1: { value: DEFAULT_LEVEL_SCALES.level1, min: 0.01, max: 0.3, step: 0.005 },
    level2: { value: DEFAULT_LEVEL_SCALES.level2, min: 0.01, max: 0.3, step: 0.005 },
    level3: { value: DEFAULT_LEVEL_SCALES.level3, min: 0.01, max: 0.3, step: 0.005 },
    level4: { value: DEFAULT_LEVEL_SCALES.level4, min: 0.01, max: 0.3, step: 0.005 },
  });

  const groupedByPath = useMemo(() => {
    const groups = new Map<string, InstanceData[]>();

    dataMatrix.forEach((row, zIndex) => {
      row.forEach((level, xIndex) => {
        const choices = getDecorationsForCell(xIndex, zIndex, level, isWinter, dev);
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
  }, [dataMatrix, startX, startZ, cellTopY, isWinter, dev]);

  const multiMeshEntries = [...groupedByPath.entries()].filter(([path]) => MULTI_MESH_PATHS.has(path));
  const regularEntries = [...groupedByPath.entries()].filter(([path]) => !MULTI_MESH_PATHS.has(path));

  return (
    <group>
      {regularEntries.map(([path, instances]) => (
        <Suspense key={path} fallback={null}>
          <DecorationGroup path={path} instances={instances} />
        </Suspense>
      ))}
      {multiMeshEntries.map(([path, instances]) => (
        <Suspense key={path} fallback={null}>
          <MultiMeshGroup path={path} instances={instances} />
        </Suspense>
      ))}
    </group>
  );
}
