import { useRef } from 'react';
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
  BEAM_HEIGHT,
  BEAM_TOP_RADIUS,
  BEAM_BOTTOM_RADIUS,
  BEAM_SEGMENTS,
  BEAM_COLOR,
  BEAM_OPACITY_MIN,
  BEAM_OPACITY_MAX,
  BEAM_BREATH_SPEED,
  EXHAUST_RING_COUNT,
  EXHAUST_RING_RADIUS,
  EXHAUST_RING_TUBE,
  EXHAUST_RING_SPEED,
  EXHAUST_RING_COLOR,
  EXHAUST_RING_OPACITY,
  EXHAUST_RING_RADIAL_SEG,
  EXHAUST_RING_TUBULAR_SEG,
} from '../../constants/constants';

interface ThrustersProps {
  glowOn?: boolean;
}

// ── 공유 geometry / material ──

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
const donutMidMat = new THREE.MeshStandardMaterial({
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

// 빔: 곧은 원통 (상하 반지름 동일)
const beamGeo = new THREE.CylinderGeometry(BEAM_TOP_RADIUS, BEAM_BOTTOM_RADIUS, BEAM_HEIGHT, BEAM_SEGMENTS, 6, true);

const beamMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: {
    uColor: { value: new THREE.Color(BEAM_COLOR) },
    uOpacityTop: { value: BEAM_OPACITY_MAX },
    uOpacityBot: { value: 0.0 },
    uBeamHeight: { value: BEAM_HEIGHT },
  },
  vertexShader: /* glsl */ `
    varying float vY;
    void main() {
      vY = position.y;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3  uColor;
    uniform float uOpacityTop;
    uniform float uOpacityBot;
    uniform float uBeamHeight;
    varying float vY;
    void main() {
      float t = clamp((vY + uBeamHeight * 0.5) / uBeamHeight, 0.0, 1.0);
      float alpha = mix(uOpacityBot, uOpacityTop, t);
      gl_FragColor = vec4(uColor, alpha);
    }
  `,
});

const BEAM_Y = -ENGINE_HOUSING_HEIGHT / 2 - BEAM_HEIGHT / 2;

// 엔진 출력 링 geometry (모든 링이 공유)
const exhaustRingGeo = new THREE.TorusGeometry(
  EXHAUST_RING_RADIUS,
  EXHAUST_RING_TUBE,
  EXHAUST_RING_RADIAL_SEG,
  EXHAUST_RING_TUBULAR_SEG,
);

const POSITIONS: [number, number, number][] = [
  [+HULL_BOTTOM_W / 2 - MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, +HULL_BOTTOM_D / 2 - MAIN_THRUSTER_INSET],
  [-HULL_BOTTOM_W / 2 + MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, +HULL_BOTTOM_D / 2 - MAIN_THRUSTER_INSET],
  [+HULL_BOTTOM_W / 2 - MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, -HULL_BOTTOM_D / 2 + MAIN_THRUSTER_INSET],
  [-HULL_BOTTOM_W / 2 + MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, -HULL_BOTTOM_D / 2 + MAIN_THRUSTER_INSET],
];

const ENGINE_COUNT = POSITIONS.length;
const TOTAL_RINGS = ENGINE_COUNT * EXHAUST_RING_COUNT;

const MID = (DONUT_EMISSIVE_INTENSITY_MIN + DONUT_EMISSIVE_INTENSITY_MAX) / 2;
const AMP = (DONUT_EMISSIVE_INTENSITY_MAX - DONUT_EMISSIVE_INTENSITY_MIN) / 2;
const BEAM_MID = (BEAM_OPACITY_MIN + BEAM_OPACITY_MAX) / 2;
const BEAM_AMP = (BEAM_OPACITY_MAX - BEAM_OPACITY_MIN) / 2;

// 링마다 시작 위상 균등 분배 (겹치지 않게)
const ringPhases = Array.from({ length: EXHAUST_RING_COUNT }, (_, i) => i / EXHAUST_RING_COUNT);

// 엔진별 링 material (opacity 개별 제어)
const exhaustMats = Array.from(
  { length: TOTAL_RINGS },
  () =>
    new THREE.MeshBasicMaterial({
      color: EXHAUST_RING_COLOR,
      transparent: true,
      opacity: EXHAUST_RING_OPACITY,
      depthWrite: false,
      toneMapped: false,
    }),
);

function SingleEngine({
  position,
  engineIdx,
  ringRefs,
}: {
  position: [number, number, number];
  engineIdx: number;
  ringRefs: React.MutableRefObject<(THREE.Mesh | null)[]>;
}) {
  return (
    <group position={position}>
      {/* 하우징 원통 */}
      <mesh geometry={housingGeo} material={housingMat} />
      {/* 상단 도넛 */}
      <mesh
        geometry={donutGeo}
        material={donutTopMat}
        position={[0, MAIN_DONUT_TOP_Y_OFFSET, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* 중간 도넛 (신규) */}
      <mesh geometry={donutGeo} material={donutMidMat} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* 하단 도넛 */}
      <mesh
        geometry={donutGeo}
        material={donutBottomMat}
        position={[0, MAIN_DONUT_BOTTOM_Y_OFFSET, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      {/* 빔 */}
      <mesh geometry={beamGeo} material={beamMat} position={[0, BEAM_Y, 0]} />
      {/* 엔진 출력 링들 */}
      {ringPhases.map((_, rIdx) => {
        const idx = engineIdx * EXHAUST_RING_COUNT + rIdx;
        return (
          <mesh
            key={rIdx}
            ref={(m) => {
              ringRefs.current[idx] = m;
            }}
            geometry={exhaustRingGeo}
            material={exhaustMats[idx]}
            rotation={[Math.PI / 2, 0, 0]}
          />
        );
      })}
    </group>
  );
}

export default function Thrusters({ glowOn = true }: ThrustersProps) {
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    if (glowOn) {
      // 도넛 숨쉬기
      donutTopMat.emissiveIntensity = MID + AMP * Math.sin(t * DONUT_BREATH_SPEED);
      donutMidMat.emissiveIntensity = MID + AMP * Math.sin(t * DONUT_BREATH_SPEED + Math.PI * 0.5);
      donutBottomMat.emissiveIntensity = MID + AMP * Math.sin(t * DONUT_BREATH_SPEED + DONUT_PHASE_OFFSET);
      // 빔 숨쉬기
      beamMat.uniforms.uOpacityTop.value = BEAM_MID + BEAM_AMP * Math.sin(t * BEAM_BREATH_SPEED);

      // 엔진 출력 링: 빔 상단→하단 루프 이동
      for (let eIdx = 0; eIdx < ENGINE_COUNT; eIdx++) {
        for (let rIdx = 0; rIdx < EXHAUST_RING_COUNT; rIdx++) {
          const idx = eIdx * EXHAUST_RING_COUNT + rIdx;
          const mesh = ringRefs.current[idx];
          const mat = exhaustMats[idx];
          if (!mesh || !mat) continue;

          // 0~1 루프 진행률 (링마다 위상 다르게)
          const progress = (t * EXHAUST_RING_SPEED + ringPhases[rIdx]) % 1;
          // 빔 상단(y=0) → 하단(y=-BEAM_HEIGHT) 이동
          mesh.position.y = -ENGINE_HOUSING_HEIGHT / 2 - progress * BEAM_HEIGHT;
          // 시작·끝에서 fade (sin으로 부드럽게)
          mat.opacity = EXHAUST_RING_OPACITY * Math.sin(progress * Math.PI);
        }
      }
    } else {
      donutTopMat.emissiveIntensity = 0;
      donutMidMat.emissiveIntensity = 0;
      donutBottomMat.emissiveIntensity = 0;
      beamMat.opacity = 0;
      exhaustMats.forEach((m) => {
        m.opacity = 0;
      });
    }
  });

  return (
    <group>
      {POSITIONS.map((pos, i) => (
        <SingleEngine key={i} position={pos} engineIdx={i} ringRefs={ringRefs} />
      ))}
    </group>
  );
}
