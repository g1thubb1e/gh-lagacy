// src/features/profile/ContributionGrid.tsx
import { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { CELL_SIZE, CELL_GAP, CELL_HEIGHT } from '../../../../constants/constants';
import { CELL_COLORS } from '../../../../constants/colors';
import CellDecoration from './CellDecoration';

const sharedCellGeo = new THREE.BoxGeometry(CELL_SIZE - CELL_GAP, CELL_HEIGHT, CELL_SIZE - CELL_GAP);
const sharedMaterials = CELL_COLORS.map(
  (color, level) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: level === 0 ? 0.95 : 0.7,
      metalness: level === 0 ? 0 : 0.1,
    }),
);

interface ContributionGridProps {
  dataMatrix: number[][];
  offsetX?: number;
  isWinter?: boolean;
  highlightCell?: { row: number; col: number } | null;
}

function CellInstances({ positions, level }: { positions: [number, number, number][]; level: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!meshRef.current) return;
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3(1, 1, 1);

    positions.forEach(([x, y, z], i) => {
      matrix.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), scale);
      meshRef.current!.setMatrixAt(i, matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  if (positions.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[sharedCellGeo, sharedMaterials[level], positions.length]}
      receiveShadow
      frustumCulled={false}
    />
  );
}

export default function ContributionGrid({
  dataMatrix,
  offsetX = 0,
  isWinter = false,
  highlightCell,
}: ContributionGridProps) {
  const rows = dataMatrix.length;
  const cols = dataMatrix[0].length;
  const startX = -(cols * CELL_SIZE) / 2 + offsetX + CELL_SIZE / 2;
  const startZ = -(rows * CELL_SIZE) / 2 + CELL_SIZE / 2;

  const cellCenterY = CELL_HEIGHT / 2;

  const cellsByLevel = useMemo(() => {
    const groups: Record<number, [number, number, number][]> = { 0: [], 1: [], 2: [], 3: [], 4: [] };
    dataMatrix.forEach((row, zIndex) => {
      row.forEach((level, xIndex) => {
        const x = startX + xIndex * CELL_SIZE;
        const z = startZ + zIndex * CELL_SIZE;
        groups[level || 0]?.push([x, cellCenterY, z]);
      });
    });
    return groups;
  }, [dataMatrix, startX, startZ, cellCenterY]);

  return (
    <group>
      {([0, 1, 2, 3, 4] as const).map((level) => (
        <CellInstances key={`cell-${level}`} positions={cellsByLevel[level]} level={level} />
      ))}

      <CellDecoration
        dataMatrix={dataMatrix}
        startX={startX}
        startZ={startZ}
        cellTopY={CELL_HEIGHT}
        isWinter={isWinter}
        highlightCell={highlightCell ? { ...highlightCell, decorationFile: 'mushroom_potion.glb', scale: 0.02, yOffset: -0.005 } : null}
      />
    </group>
  );
}
