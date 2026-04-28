import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  EMITTER_RING_RADIUS,
  EMITTER_RING_TUBE,
  EMITTER_RING_RADIAL_SEG,
  EMITTER_RING_TUBULAR_SEG,
  EMITTER_RING_COUNT,
  EMITTER_RING_LIFETIME,
  EMITTER_RING_FALL_DISTANCE,
  EMITTER_RING_COLOR,
  EMITTER_RING_EMISSIVE_INTENSITY,
  ENGINE_HOUSING_HEIGHT,
  MAIN_THRUSTER_INSET,
  MAIN_THRUSTER_Y,
  HULL_BOTTOM_W,
  HULL_BOTTOM_D,
} from '../../constants/constants';

interface ThrusterEmittersProps {
  enabled?: boolean;
}

const ringGeo = new THREE.TorusGeometry(
  EMITTER_RING_RADIUS,
  EMITTER_RING_TUBE,
  EMITTER_RING_RADIAL_SEG,
  EMITTER_RING_TUBULAR_SEG,
);

const ENGINE_POSITIONS: [number, number, number][] = [
  [+HULL_BOTTOM_W / 2 - MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, +HULL_BOTTOM_D / 2 - MAIN_THRUSTER_INSET],
  [-HULL_BOTTOM_W / 2 + MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, +HULL_BOTTOM_D / 2 - MAIN_THRUSTER_INSET],
  [+HULL_BOTTOM_W / 2 - MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, -HULL_BOTTOM_D / 2 + MAIN_THRUSTER_INSET],
  [-HULL_BOTTOM_W / 2 + MAIN_THRUSTER_INSET, MAIN_THRUSTER_Y, -HULL_BOTTOM_D / 2 + MAIN_THRUSTER_INSET],
];

const TOTAL = ENGINE_POSITIONS.length * EMITTER_RING_COUNT;

export default function ThrusterEmitters({ enabled = false }: ThrusterEmittersProps) {
  // 1) Hooks — 조건과 무관하게 항상 호출
  const ringRefs = useRef<(THREE.Mesh | null)[]>([]);

  const materials = useMemo(
    () =>
      Array.from(
        { length: TOTAL },
        () =>
          new THREE.MeshStandardMaterial({
            color: EMITTER_RING_COLOR,
            emissive: EMITTER_RING_COLOR,
            emissiveIntensity: EMITTER_RING_EMISSIVE_INTENSITY,
            transparent: true,
            opacity: 0,
            toneMapped: false,
            depthWrite: false,
          }),
      ),
    [],
  );

  const phaseOffsets = useMemo(() => Array.from({ length: TOTAL }, (_, i) => (i / TOTAL) * EMITTER_RING_LIFETIME), []);

  useFrame((state) => {
    if (!enabled) return; // hook 은 등록, 매 프레임 작업만 건너뜀

    const t = state.clock.getElapsedTime();
    for (let i = 0; i < TOTAL; i++) {
      const ring = ringRefs.current[i];
      const mat = materials[i];
      if (!ring || !mat) continue;

      const localT = ((t + phaseOffsets[i]) % EMITTER_RING_LIFETIME) / EMITTER_RING_LIFETIME;

      ring.position.y = -ENGINE_HOUSING_HEIGHT / 2 - EMITTER_RING_FALL_DISTANCE * localT;
      mat.opacity = Math.sin(localT * Math.PI) * 0.85;

      const s = 1 + localT * 0.3;
      ring.scale.setScalar(s);
    }
  });

  // 2) 비활성 시 렌더 생략 — hooks 모두 호출된 뒤
  if (!enabled) return null;

  // 3) 기존 JSX 그대로
  return (
    <group>
      {ENGINE_POSITIONS.map((enginePos, eIdx) => (
        <group key={eIdx} position={enginePos}>
          {Array.from({ length: EMITTER_RING_COUNT }, (_, rIdx) => {
            const idx = eIdx * EMITTER_RING_COUNT + rIdx;
            return (
              <mesh
                key={rIdx}
                ref={(m) => {
                  ringRefs.current[idx] = m;
                }}
                geometry={ringGeo}
                material={materials[idx]}
                rotation={[Math.PI / 2, 0, 0]}
              />
            );
          })}
        </group>
      ))}
    </group>
  );
}
