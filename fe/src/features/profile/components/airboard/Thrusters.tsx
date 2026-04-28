import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  ENGINE_HOUSING_RADIUS,
  ENGINE_HOUSING_HEIGHT,
  ENGINE_HOUSING_SEGMENTS,
  ENGINE_HOUSING_COLOR,
  MAIN_DONUT_RADIUS,
  MAIN_DONUT_TUBE,
  MAIN_DONUT_RADIAL_SEG,
  MAIN_DONUT_TUBULAR_SEG,
  MAIN_DONUT_TOP_Y_OFFSET,
  MAIN_DONUT_BOTTOM_Y_OFFSET,
  DONUT_COLOR_MAIN,
  DONUT_EMISSIVE_INTENSITY_MIN,
  DONUT_EMISSIVE_INTENSITY_MAX,
  DONUT_BREATH_SPEED,
  DONUT_PHASE_OFFSET,
  MAIN_THRUSTER_INSET,
  MAIN_THRUSTER_Y,
  HULL_BOTTOM_W,
  HULL_BOTTOM_D,
} from '../../constants/constants';

interface ThrustersProps {
  glowOn?: boolean;
}

const housingGeo = new THREE.CylinderGeometry(
  ENGINE_HOUSING_RADIUS,
  ENGINE_HOUSING_RADIUS,
  ENGINE_HOUSING_HEIGHT,
  ENGINE_HOUSING_SEGMENTS,
);
const housingMat = new THREE.MeshStandardMaterial({
  color: ENGINE_HOUSING_COLOR,
  roughness: 0.4,
  metalness: 0.7,
});

const donutGeo = new THREE.TorusGeometry(
  MAIN_DONUT_RADIUS,
  MAIN_DONUT_TUBE,
  MAIN_DONUT_RADIAL_SEG,
  MAIN_DONUT_TUBULAR_SEG,
);
const donutTopMat = new THREE.MeshStandardMaterial({
  color: DONUT_COLOR_MAIN,
  emissive: DONUT_COLOR_MAIN,
  emissiveIntensity: DONUT_EMISSIVE_INTENSITY_MIN,
  toneMapped: false,
});
const donutBottomMat = new THREE.MeshStandardMaterial({
  color: DONUT_COLOR_MAIN,
  emissive: DONUT_COLOR_MAIN,
  emissiveIntensity: DONUT_EMISSIVE_INTENSITY_MIN,
  toneMapped: false,
});

const POSITIONS: [number, number, number][] = [
  [+HULL_BOTTOM_W / 2 - MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, +HULL_BOTTOM_D / 2 - MAIN_THRUSTER_INSET],
  [-HULL_BOTTOM_W / 2 + MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, +HULL_BOTTOM_D / 2 - MAIN_THRUSTER_INSET],
  [+HULL_BOTTOM_W / 2 - MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, -HULL_BOTTOM_D / 2 + MAIN_THRUSTER_INSET],
  [-HULL_BOTTOM_W / 2 + MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, -HULL_BOTTOM_D / 2 + MAIN_THRUSTER_INSET],
];

const MID = (DONUT_EMISSIVE_INTENSITY_MIN + DONUT_EMISSIVE_INTENSITY_MAX) / 2;
const AMP = (DONUT_EMISSIVE_INTENSITY_MAX - DONUT_EMISSIVE_INTENSITY_MIN) / 2;

function SingleEngine({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 하우징: 헐 바닥에 절반 매립 (그룹 원점 = HULL_BOTTOM_Y) */}
      <mesh geometry={housingGeo} material={housingMat} />
      {/* 상단 도넛: 하우징 상단 림 */}
      <mesh
        geometry={donutGeo}
        material={donutTopMat}
        position={[0, MAIN_DONUT_TOP_Y_OFFSET, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* 하단 도넛: 하우징 하단 림 */}
      <mesh
        geometry={donutGeo}
        material={donutBottomMat}
        position={[0, MAIN_DONUT_BOTTOM_Y_OFFSET, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
    </group>
  );
}

export default function Thrusters({ glowOn = true }: ThrustersProps) {
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (glowOn) {
      donutTopMat.emissiveIntensity = MID + AMP * Math.sin(t * DONUT_BREATH_SPEED);
      donutBottomMat.emissiveIntensity = MID + AMP * Math.sin(t * DONUT_BREATH_SPEED + DONUT_PHASE_OFFSET);
    } else {
      donutTopMat.emissiveIntensity = 0;
      donutBottomMat.emissiveIntensity = 0;
    }
  });

  return (
    <group>
      {POSITIONS.map((pos, i) => (
        <SingleEngine key={i} position={pos} />
      ))}
    </group>
  );
}
