// src/features/profile/components/project-box/ProjectBox.tsx

import { useGLTF } from '@react-three/drei';
import { useMemo } from 'react';
import { useDevControls } from '../../../../hooks/useDevControls';
import CollisionBox from '../CollisionBox';

interface ProjectBoxProps {
  position?: [number, number, number];
  count?: number;
}

function getAssetPath(count: number): string | null {
  if (count <= 0) return null;
  if (count <= 2) return '/models/profile/repoList/Containers_Box_Small.glb';
  if (count <= 4) return '/models/profile/repoList/Containers_Box_Large.glb';
  if (count <= 7) return '/models/profile/repoList/Containers_Pile_Small.glb';
  return '/models/profile/repoList/Containers_Pile_Medium.glb';
}

export default function ProjectBox({ position = [0, 0, 0], count = 0 }: ProjectBoxProps) {
  const path = getAssetPath(count);

  const collisionDev = useDevControls('ProjectBox Collision', {
    sizeX: { value: 1.3, min: 0.1, max: 5, step: 0.05 },
    sizeY: { value: 1.0, min: 0.1, max: 5, step: 0.05 },
    sizeZ: { value: 1.3, min: 0.1, max: 5, step: 0.05 },
    offsetX: { value: 1.0, min: -2, max: 2, step: 0.05 },
    offsetY: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetZ: { value: 0.3, min: -2, max: 2, step: 0.05 },
    debug: { value: false },
  });

  const model = useDevControls('ProjectBox Model', {
    posX: { value: 1.05, min: -2, max: 2, step: 0.01 },
    posY: { value: 0, min: -2, max: 2, step: 0.01 },
    posZ: { value: 0.41, min: -2, max: 2, step: 0.01 },
    rotX: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    rotY: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    rotZ: { value: 0, min: -Math.PI, max: Math.PI, step: 0.01 },
    scale: { value: 1, min: 0.1, max: 5, step: 0.01 },
  });

  return (
    <>
      <group position={position}>
        {path && <CargoZoneDecal centerX={model.posX} centerZ={model.posZ} />}
        {path && <BoxModel path={path} model={model} />}
      </group>
      <CollisionBox
        position={[
          position[0] + collisionDev.offsetX,
          position[1] + collisionDev.offsetY,
          position[2] + collisionDev.offsetZ,
        ]}
        size={[collisionDev.sizeX, collisionDev.sizeY, collisionDev.sizeZ]}
        debug={collisionDev.debug}
      />
    </>
  );
}

function CargoZoneDecal({ centerX, centerZ }: { centerX: number; centerZ: number }) {
  const dev = useDevControls('ProjectBox CargoZone', {
    size: { value: 1.8, min: 0.5, max: 3, step: 0.01 },
    cornerLen: { value: 0.35, min: 0.05, max: 1, step: 0.01 },
    lineWidth: { value: 0.025, min: 0.005, max: 0.08, step: 0.005 },
    yOffset: { value: 0.001, min: -0.2, max: 0.5, step: 0.005 },
    color: { value: '#5BE9FF' },
    opacity: { value: 0.75, min: 0, max: 1, step: 0.01 },
  });

  const half = dev.size / 2;
  const lw = dev.lineWidth;
  const cl = dev.cornerLen;

  const corners = useMemo(() => {
    const positions: Array<{ pos: [number, number, number]; scale: [number, number, number] }> = [];
    const signs: Array<[number, number]> = [
      [-1, -1], [1, -1], [-1, 1], [1, 1],
    ];

    for (const [sx, sz] of signs) {
      positions.push({
        pos: [sx * (half - cl / 2), 0, sz * half],
        scale: [cl, lw, 1],
      });
      positions.push({
        pos: [sx * half, 0, sz * (half - cl / 2)],
        scale: [lw, cl, 1],
      });
    }
    return positions;
  }, [half, cl, lw]);

  return (
    <group position={[centerX, dev.yOffset, centerZ]}>
      {corners.map((c, i) => (
        <mesh key={i} position={c.pos} scale={c.scale} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            color={dev.color}
            transparent
            opacity={dev.opacity}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function BoxModel({ path, model }: { path: string; model: { posX: number; posY: number; posZ: number; rotX: number; rotY: number; rotZ: number; scale: number } }) {
  const { scene } = useGLTF(path);
  const cloned = useMemo(() => scene.clone(), [scene]);

  return (
    <primitive
      object={cloned}
      position={[model.posX, model.posY, model.posZ]}
      rotation={[model.rotX, model.rotY, model.rotZ]}
      scale={model.scale}
    />
  );
}

useGLTF.preload('/models/profile/repoList/Containers_Box_Small.glb');
useGLTF.preload('/models/profile/repoList/Containers_Box_Large.glb');
useGLTF.preload('/models/profile/repoList/Containers_Pile_Medium.glb');
useGLTF.preload('/models/profile/repoList/Containers_Pile_Large.glb');