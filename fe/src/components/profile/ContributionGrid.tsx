// src/components/profile/ContributionGrid.tsx
import * as THREE from 'three';
import { CELL_COLORS, CELL_SIZE, CELL_GAP, CELL_HEIGHT } from '../../constants';
import GrassBlade from './GrassBlade';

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
}

export default function ContributionGrid({ dataMatrix, offsetX = 0 }: ContributionGridProps) {
  const rows = dataMatrix.length;
  const cols = dataMatrix[0].length;
  const startX = -(cols * CELL_SIZE) / 2 + offsetX;
  const startZ = -(rows * CELL_SIZE) / 2;

  return (
    <group position={[startX, 0.22, startZ]}>
      {dataMatrix.map((row, zIndex) =>
        row.map((level, xIndex) => {
          const x = xIndex * CELL_SIZE;
          const z = zIndex * CELL_SIZE;
          return (
            <group key={`${xIndex}-${zIndex}`} position={[x, 0, z]}>
              <mesh
                geometry={sharedCellGeo}
                material={sharedMaterials[level || 0]}
                position={[0, CELL_HEIGHT / 2, 0]}
                receiveShadow
              />
              {level > 0 && <GrassBlade level={level} position={[0, CELL_HEIGHT, 0]} />}
            </group>
          );
        }),
      )}
    </group>
  );
}
