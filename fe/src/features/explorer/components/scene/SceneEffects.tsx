import { forwardRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

export function Loader() {
  return (
    <Html center>
      <div className="loader-container bg-transparent text-white flex items-center justify-center">
        <div className="text-xs uppercase tracking-widest opacity-50">Initializing Scene...</div>
      </div>
    </Html>
  )
}


export function SceneFog({ isSearchMode }: { isSearchMode: boolean }) {
  useFrame((state, delta) => {
    const fog = state.scene.fog as THREE.Fog
    if (fog) {
      const dt = Math.min(delta, 0.1);
      const targetFar = isSearchMode ? 0.1 : 200
      fog.far = THREE.MathUtils.lerp(fog.far, targetFar, dt * 1.5)
    }
  });

  return <fog attach="fog" args={['#0b0e14', 0, 0.1]} />; // Deep space dark matching background
}

export const DistantSun = forwardRef<THREE.Mesh, any>((_, ref) => {
  return (
    <mesh ref={ref} position={[-100, 30, 100]}>
      <sphereGeometry args={[1, 10, 10]} />
      {/* emissive 속성을 가진 StandardMaterial로 변경하여 Bloom 효과를 잘 받도록 함 */}
      <meshStandardMaterial emissive="#ff8855" emissiveIntensity={70} color="black" toneMapped={false} />
    </mesh>
  )
})
