// src/features/profile/ContributionGrid.tsx
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { CELL_SIZE, CELL_GAP, CELL_HEIGHT } from '../../../../constants/constants';
import { CELL_COLORS, GRASS_COLORS } from '../../../../constants/colors';

const sharedCellGeo = new THREE.BoxGeometry(CELL_SIZE - CELL_GAP, CELL_HEIGHT, CELL_SIZE - CELL_GAP);
const sharedMaterials = CELL_COLORS.map(
  (color, level) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: level === 0 ? 0.95 : 0.7,
      metalness: level === 0 ? 0 : 0.1,
    }),
);

// 레벨별 잔디 색상 재질 (4개만 미리 생성)
const grassMaterials = GRASS_COLORS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));

interface ContributionGridProps {
  dataMatrix: number[][];
  offsetX?: number;
}

// 잔디 인스턴스 렌더러 — 레벨별로 1개씩
function GrassInstances({
  positions,
  level,
  grassGeo,
}: {
  positions: [number, number, number][];
  level: number;
  grassGeo: THREE.BufferGeometry;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!meshRef.current) return;
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3(0.15, 0.15, 0.15);

    positions.forEach(([x, y, z], i) => {
      // 인스턴스마다 위치·스케일 행렬 설정
      matrix.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), scale);
      meshRef.current!.setMatrixAt(i, matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  if (positions.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[grassGeo, grassMaterials[level - 1] ?? grassMaterials[0], positions.length]} />
  );
}

function CellInstances({ positions, level }: { positions: [number, number, number][]; level: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!meshRef.current) return;
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3(1, 1, 1);

    positions.forEach(([x, y, z], i) => {
      // 인스턴스마다 위치 정보 설정
      matrix.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), scale);
      meshRef.current!.setMatrixAt(i, matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  if (positions.length === 0) return null;

  return <instancedMesh ref={meshRef} args={[sharedCellGeo, sharedMaterials[level], positions.length]} receiveShadow />;
}

export default function ContributionGrid({ dataMatrix, offsetX = 0 }: ContributionGridProps) {
  const { scene } = useGLTF('/models/profile/grass_plant.glb');

  const grassGeo = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null;
    scene.traverse((obj) => {
      if (!geo && (obj as THREE.Mesh).isMesh) {
        geo = (obj as THREE.Mesh).geometry;
      }
    });
    return geo ?? new THREE.BoxGeometry(0.05, 0.2, 0.05);
  }, [scene]);

  const rows = dataMatrix.length;
  const cols = dataMatrix[0].length;
  const startX = -(cols * CELL_SIZE) / 2 + offsetX + CELL_SIZE / 2;
  const startZ = -(rows * CELL_SIZE) / 2 + CELL_SIZE / 2;

  // 기존: 잔디(Grass) 레벨별 위치 그룹핑
  const grassByLevel = useMemo(() => {
    const groups: Record<number, [number, number, number][]> = { 1: [], 2: [], 3: [], 4: [] };
    dataMatrix.forEach((row, zIndex) => {
      row.forEach((level, xIndex) => {
        if (level > 0) {
          const x = startX + xIndex * CELL_SIZE;
          const z = startZ + zIndex * CELL_SIZE;
          const y = 0.22 + CELL_HEIGHT;
          groups[level]?.push([x, y, z]);
        }
      });
    });
    return groups;
  }, [dataMatrix, startX, startZ]);

  // ▼ [추가] 바닥 격자(Cell) 레벨별 위치 그룹핑 (레벨 0 포함) ▼
  const cellsByLevel = useMemo(() => {
    const groups: Record<number, [number, number, number][]> = { 0: [], 1: [], 2: [], 3: [], 4: [] };
    dataMatrix.forEach((row, zIndex) => {
      row.forEach((level, xIndex) => {
        const x = xIndex * CELL_SIZE;
        const z = zIndex * CELL_SIZE;
        const y = CELL_HEIGHT / 2;
        groups[level || 0]?.push([x, y, z]);
      });
    });
    return groups;
  }, [dataMatrix]);

  return (
    <group position={[0, 0, 0]}>
      {/* 셀 격자 - 기존의 맵핑을 제거하고 CellInstances 적용 */}
      <group position={[startX, 0.22, startZ]}>
        {([0, 1, 2, 3, 4] as const).map((level) => (
          <CellInstances key={`cell-${level}`} positions={cellsByLevel[level]} level={level} />
        ))}
      </group>

      {/* 잔디: 레벨별 InstancedMesh 4개 */}
      {([1, 2, 3, 4] as const).map((level) => (
        <GrassInstances key={level} positions={grassByLevel[level]} level={level} grassGeo={grassGeo} />
      ))}
    </group>
  );
}
