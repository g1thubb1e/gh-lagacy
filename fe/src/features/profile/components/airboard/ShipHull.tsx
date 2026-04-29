import { useMemo } from 'react';
import * as THREE from 'three';
import {
  HULL_TOP_W,
  HULL_TOP_D,
  HULL_BOTTOM_W,
  HULL_BOTTOM_D,
  HULL_TOP_Y,
  HULL_BOTTOM_Y,
  HULL_COLOR,
  HULL_PANEL_COLOR,
} from '../../constants/constants';

interface ShipHullProps {
  showPanelLines?: boolean;
}

const PANEL_GEO = new THREE.BoxGeometry(HULL_TOP_W * 0.7, 0.04, 0.02);
const PANEL_MAT = new THREE.MeshStandardMaterial({
  color: HULL_PANEL_COLOR,
  roughness: 0.6,
  metalness: 0.5,
});

export default function ShipHull({ showPanelLines = true }: ShipHullProps) {
  const hullGeo = useMemo(() => {
    const hw = HULL_TOP_W / 2;
    const hd = HULL_TOP_D / 2;
    const bw = HULL_BOTTOM_W / 2;
    const bd = HULL_BOTTOM_D / 2;
    const ty = HULL_TOP_Y;
    const by = HULL_BOTTOM_Y;

    // prettier-ignore
    const positions = new Float32Array([
      +hw, ty, +hd,  // v0 top front-right
      -hw, ty, +hd,  // v1 top front-left
      -hw, ty, -hd,  // v2 top back-left
      +hw, ty, -hd,  // v3 top back-right
      +bw, by, +bd,  // v4 bottom front-right
      -bw, by, +bd,  // v5 bottom front-left
      -bw, by, -bd,  // v6 bottom back-left
      +bw, by, -bd,  // v7 bottom back-right
    ]);

    // prettier-ignore
    const indices = new Uint16Array([
      0, 2, 1,  0, 3, 2,  // top    (+y)
      4, 5, 6,  4, 6, 7,  // bottom (-y)
      0, 1, 5,  0, 5, 4,  // front  (+z)
      3, 7, 6,  3, 6, 2,  // back   (-z)
      3, 0, 4,  3, 4, 7,  // right  (+x)
      2, 6, 5,  2, 5, 1,  // left   (-x)
    ]);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(new THREE.BufferAttribute(indices, 1));
    geo.computeVertexNormals();
    return geo;
  }, []);

  const yMid = (HULL_TOP_Y + HULL_BOTTOM_Y) / 2;
  const zFront = (HULL_TOP_D / 2 + HULL_BOTTOM_D / 2) / 2 + 0.01;
  const xSide = (HULL_TOP_W / 2 + HULL_BOTTOM_W / 2) / 2 + 0.01;

  return (
    <group>
      <mesh geometry={hullGeo} castShadow={false} receiveShadow={false}>
        <meshStandardMaterial color={HULL_COLOR} roughness={0.4} metalness={0.7} />
      </mesh>

      {showPanelLines && (
        <>
          <mesh
            geometry={PANEL_GEO}
            material={PANEL_MAT}
            position={[0, yMid, zFront]}
            castShadow={false}
            receiveShadow={false}
          />
          <mesh
            geometry={PANEL_GEO}
            material={PANEL_MAT}
            position={[0, yMid, -zFront]}
            castShadow={false}
            receiveShadow={false}
          />
          <mesh
            geometry={PANEL_GEO}
            material={PANEL_MAT}
            position={[xSide, yMid, 0]}
            rotation={[0, Math.PI / 2, 0]}
            castShadow={false}
            receiveShadow={false}
          />
          <mesh
            geometry={PANEL_GEO}
            material={PANEL_MAT}
            position={[-xSide, yMid, 0]}
            rotation={[0, Math.PI / 2, 0]}
            castShadow={false}
            receiveShadow={false}
          />
        </>
      )}
    </group>
  );
}
