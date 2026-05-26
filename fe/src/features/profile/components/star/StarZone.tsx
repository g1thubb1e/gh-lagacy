// src/features/profile/components/star/StarZone.tsx
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStarInteractionStore } from '../../stores/starInteractionStore';

interface StarZoneProps {
  position: [number, number, number];
  size: [number, number];
}

const COLOR = '#fbfb5b';
const GLOW_HEIGHT = 0.5;

// 파티클 설정
const PARTICLE_COUNT = 24;
const PARTICLE_HEIGHT = 0.8;
const PARTICLE_SIZE = 0.06;

function createGradientTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 1)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function StarZone({ position, size }: StarZoneProps) {
  const particleMeshRef = useRef<THREE.InstancedMesh>(null);
  const glowMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const dotMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const transitionRef = useRef(0);

  const [w, d] = size;
  const hw = w / 2;
  const hd = d / 2;

  const gradientTex = useMemo(() => createGradientTexture(), []);

  // 상수 변경
  const DOT_SIZE = 0.06; // 더 크게 (0.06 → 0.1)
  const DOT_SPACING = 0.03; // 간격도 살짝 키움
  const DOT_HEIGHT = 0.08; // 보드 위 높이 (살짝만 띄움)

  // dotPositions 계산을 계단식으로
  const dotPositions = useMemo(() => {
    const positions: { pos: [number, number, number]; layer: number }[] = [];
    const y = DOT_HEIGHT;
    const offset = DOT_SIZE; // 계단 어긋남 폭

    const wCount = Math.max(2, Math.floor(w / DOT_SPACING));
    const dCount = Math.max(2, Math.floor(d / DOT_SPACING));

    // 위/아래 변 — 도트를 2줄로 (안쪽/바깥쪽 살짝 들쭉날쭉)
    for (let i = 0; i <= wCount; i++) {
      const x = -hw + (w * i) / wCount;
      const jitter = i % 2 === 0 ? 0 : offset; // 짝수/홀수 어긋남
      positions.push({ pos: [x, y, -hd - jitter], layer: 0 });
      positions.push({ pos: [x, y, hd + jitter], layer: 0 });
    }
    for (let i = 1; i < dCount; i++) {
      const z = -hd + (d * i) / dCount;
      const jitter = i % 2 === 0 ? 0 : offset;
      positions.push({ pos: [-hw - jitter, y, z], layer: 0 });
      positions.push({ pos: [hw + jitter, y, z], layer: 0 });
    }

    return positions;
  }, [w, d, hw, hd]);

  const glowPlanes = useMemo(
    () => [
      { pos: [0, GLOW_HEIGHT / 2 + 0.05, -hd], rot: [0, 0, 0], width: w },
      { pos: [0, GLOW_HEIGHT / 2 + 0.05, hd], rot: [0, Math.PI, 0], width: w },
      { pos: [-hw, GLOW_HEIGHT / 2 + 0.05, 0], rot: [0, -Math.PI / 2, 0], width: d },
      { pos: [hw, GLOW_HEIGHT / 2 + 0.05, 0], rot: [0, Math.PI / 2, 0], width: d },
    ],
    [w, d, hw, hd],
  );

  const particles = useMemo(() => {
    return Array.from({ length: PARTICLE_COUNT }, () => {
      const edge = Math.floor(Math.random() * 4);
      let x = 0,
        z = 0;
      if (edge === 0) {
        x = (Math.random() - 0.5) * w;
        z = -hd;
      } else if (edge === 1) {
        x = (Math.random() - 0.5) * w;
        z = hd;
      } else if (edge === 2) {
        x = -hw;
        z = (Math.random() - 0.5) * d;
      } else {
        x = hw;
        z = (Math.random() - 0.5) * d;
      }

      return {
        x,
        z,
        phase: Math.random(),
        speed: 0.4 + Math.random() * 0.3,
      };
    });
  }, [w, d, hw, hd]);

  const tmpObj = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const currentMode = useStarInteractionStore.getState().mode;
    const isActive = currentMode === 'inZone' || currentMode === 'closeup';

    const t = state.clock.elapsedTime;

    const targetTransition = isActive ? 1 : 0;
    transitionRef.current = THREE.MathUtils.lerp(transitionRef.current, targetTransition, delta * 6);
    const tr = transitionRef.current;

    const dotOpacity = 0.7 + (0.95 - 0.7) * tr;
    dotMatRefs.current.forEach((mat) => {
      if (mat) mat.opacity = dotOpacity;
    });

    const baseOpacity = 0.35 + (0.7 - 0.35) * tr;
    const pulse = Math.sin(t * 2) * 0.1 * tr;
    const opacity = baseOpacity + pulse;

    glowMatRefs.current.forEach((mat) => {
      if (mat) mat.opacity = opacity;
    });

    const mesh = particleMeshRef.current;
    if (!mesh) return;

    if (tr < 0.01 && !isActive) {
      mesh.scale.setScalar(0);
      return;
    }
    mesh.scale.setScalar(1);

    const cam = state.camera;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = particles[i];
      p.phase = (p.phase + delta * p.speed) % 1;

      const y = p.phase * PARTICLE_HEIGHT;
      const fade = Math.sin(p.phase * Math.PI);

      tmpObj.position.set(p.x, y, p.z);
      tmpObj.scale.setScalar(PARTICLE_SIZE * fade * tr);
      tmpObj.lookAt(cam.position); // 카메라 향함 (billboard)
      tmpObj.updateMatrix();

      mesh.setMatrixAt(i, tmpObj.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position}>
      {/* 도트 라인 — 보드 위에 평평하게 누운 픽셀 */}
      {dotPositions.map((d, i) => (
        <mesh
          key={i}
          position={d.pos}
          rotation={[-Math.PI / 2, 0, 0]} // 수평으로 눕힘
        >
          <planeGeometry args={[DOT_SIZE, DOT_SIZE]} />
          <meshBasicMaterial
            ref={(m) => {
              dotMatRefs.current[i] = m;
            }}
            color={COLOR}
            transparent
            opacity={0.7}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {/* 4면 가장자리 빛 (그라데이션) */}
      {glowPlanes.map((g, i) => (
        <mesh
          key={i}
          position={g.pos as [number, number, number]}
          rotation={g.rot as [number, number, number]}
          renderOrder={i + 1}
        >
          <planeGeometry args={[g.width, GLOW_HEIGHT]} />
          <meshBasicMaterial
            ref={(m) => {
              glowMatRefs.current[i] = m;
            }}
            color={COLOR}
            map={gradientTex}
            alphaMap={gradientTex}
            transparent
            opacity={0.5}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* 진입 시 파티클 (네모, 카메라 향함) */}
      <instancedMesh ref={particleMeshRef} args={[undefined, undefined, PARTICLE_COUNT]} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={COLOR} toneMapped={false} transparent side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  );
}
