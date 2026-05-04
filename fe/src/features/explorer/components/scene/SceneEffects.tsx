import { forwardRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useProgress } from '@react-three/drei';
import * as THREE from 'three';

export function Loader() {
  useProgress()
  return (
    <Html center>
      <div className="loader-container bg-transparent text-white">
      </div>
    </Html>
  )
}

export function SceneFog({ isSearchMode }: { isSearchMode: boolean }) {
  useFrame((state, delta) => {
    const fog = state.scene.fog as THREE.Fog
    if (fog) {
      const targetFar = isSearchMode ? 0.1 : 200
      fog.far = THREE.MathUtils.lerp(fog.far, targetFar, delta * 1.5)
    }
  });

  return <fog attach="fog" args={['#0b0e14', 0, 0.1]} />; // Deep space dark matching background
}

export const DistantSun = forwardRef<THREE.Mesh, any>((_, ref) => {
  return (
    <mesh ref={ref} position={[-100, 40, 100]}>
      <sphereGeometry args={[1, 10, 10]} />
      {/* emissive 속성을 가진 StandardMaterial로 변경하여 Bloom 효과를 잘 받도록 함 */}
      <meshStandardMaterial emissive="#ff8855" emissiveIntensity={50} color="black" toneMapped={false} />
    </mesh>
  )
})
