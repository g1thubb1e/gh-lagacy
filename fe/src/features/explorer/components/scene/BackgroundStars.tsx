import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

import {
  WARP_STAR_COUNT,
  WARP_SPEED_MULTIPLIER,
  WARP_STRETCH_MULTIPLIER,
  WARP_OPACITY_MAX,
  WARP_RADIUS_MIN,
  WARP_RADIUS_MAX,
  WARP_Z_START,
  WARP_Z_END
} from '../../constants/scene';

interface BackgroundStarsProps {
  count: number
  isWarping?: boolean
}

/*
function StaticDust({ count, size, color, radiusMin, radiusMax, opacity, speedY, speedZ }: any) {
  const pointsRef = useRef<THREE.Points>(null);

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(255,255,255,1)');
      gradient.addColorStop(0.3, 'rgba(255,255,255,0.5)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);

  const [positions] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = radiusMin + Math.random() * (radiusMax - radiusMin)
      const theta = 2 * Math.PI * Math.random()
      const phi = Math.acos(2 * Math.random() - 1)

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)
    }
    return [pos]
  }, [count, radiusMin, radiusMax])

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * speedY
      pointsRef.current.rotation.z += delta * speedZ
    }
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        color={color}
        transparent
        opacity={opacity}
        sizeAttenuation={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        map={texture}
        fog={false}
      />
    </points>
  )
}
*/

// Sub-component for the Warp effect
function WarpStars({ active }: { active: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const intensity = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { geometry, material, initialPositions } = useMemo(() => {
    // Extremely thin cylinder
    const geo = new THREE.CylinderGeometry(0.004, 0.004, 1, 4);
    geo.rotateX(Math.PI / 2); // align with Z axis

    // Very subtle, soft blueish material
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.5, 0.6, 0.8),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      fog: false
    });

    const positions = new Float32Array(WARP_STAR_COUNT * 3);
    for (let i = 0; i < WARP_STAR_COUNT; i++) {
      // spread widely around the camera
      const angle = Math.random() * Math.PI * 2;
      const radius = WARP_RADIUS_MIN + Math.random() * (WARP_RADIUS_MAX - WARP_RADIUS_MIN);

      // Local space relative to camera: camera is at (0,0,0) looking down -Z
      positions[i * 3] = Math.cos(angle) * radius; // x
      positions[i * 3 + 1] = Math.sin(angle) * radius; // y
      positions[i * 3 + 2] = WARP_Z_START - Math.random() * (WARP_Z_START - WARP_Z_END); // z
    }

    return { geometry: geo, material: mat, initialPositions: positions };
  }, []);

  useFrame(({ camera }, delta) => {
    const target = active ? 1 : 0;
    intensity.current = THREE.MathUtils.lerp(intensity.current, target, delta * 2);

    if (material) {
      material.opacity = intensity.current * WARP_OPACITY_MAX;
    }

    if (meshRef.current) {
      // Lock the entire instanced mesh to the camera's position and rotation
      meshRef.current.position.copy(camera.position);
      meshRef.current.quaternion.copy(camera.quaternion);

      if (intensity.current > 0.01) {
        const speed = WARP_SPEED_MULTIPLIER * intensity.current;

        for (let i = 0; i < WARP_STAR_COUNT; i++) {
          const x = initialPositions[i * 3];
          const y = initialPositions[i * 3 + 1];
          let z = initialPositions[i * 3 + 2];

          // Move towards camera (+Z direction in local space)
          z += speed * delta;

          // Reset when it passes behind the camera (z > 5)
          if (z > 5) {
            z = WARP_Z_END + Math.random() * 50;
          }

          initialPositions[i * 3 + 2] = z;

          dummy.position.set(x, y, z);

          const stretch = 1 + intensity.current * WARP_STRETCH_MULTIPLIER;
          dummy.scale.set(1, 1, stretch);

          dummy.updateMatrix();
          meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, WARP_STAR_COUNT]}
      frustumCulled={false}
    />
  );
}

export function BackgroundStars({ count, isWarping = false }: BackgroundStarsProps) {
  const pointsRef = useRef<THREE.Points>(null)

  const [positions, colors] = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const color = new THREE.Color()

    for (let i = 0; i < count; i++) {
      // Create a massive spherical distribution for stars (r 40~100)
      const r = 40 + Math.random() * 60
      const theta = 2 * Math.PI * Math.random()
      const phi = Math.acos(2 * Math.random() - 1)

      const x = r * Math.sin(phi) * Math.cos(theta)
      const y = r * Math.sin(phi) * Math.sin(theta)
      const z = r * Math.cos(phi)

      pos[i * 3] = x
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = z

      // Colors ranging from white to slight blue/purple
      color.setHSL(0.6 + Math.random() * 0.2, 0.8, Math.random() * 0.5 + 0.5)
      col[i * 3] = color.r
      col[i * 3 + 1] = color.g
      col[i * 3 + 2] = color.b
    }
    return [pos, col]
  }, [count])

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.02
      pointsRef.current.rotation.z += delta * 0.005
    }
  })

  return (
    <>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[colors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          vertexColors
          transparent
          opacity={0.9}
          sizeAttenuation={true}
          fog={false}
        />
      </points>
      <WarpStars active={isWarping} />

      {/* Space Dust - replaces Sparkles to prevent flashing
      <StaticDust count={2000} size={1.0} color="#ffffff" radiusMin={35} radiusMax={80} opacity={0.15} speedY={0.015} speedZ={0.005} /> */}

      {/* Subtle Fog Masses */}
      {/* <StaticDust count={150} size={1} color="#88ccff" radiusMin={40} radiusMax={80} opacity={0.03} speedY={-0.01} speedZ={0.002} />
      <StaticDust count={100} size={1} color="#ff88cc" radiusMin={45} radiusMax={80} opacity={0.02} speedY={0.01} speedZ={-0.003} /> */}
    </>
  )
}
