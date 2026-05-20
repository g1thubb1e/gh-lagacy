import { useTexture } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'

interface BackgroundSkyProps {
  intensity: number;
}

export function BackgroundSky({ intensity }: BackgroundSkyProps) {
  // Load the direct texture image instead of massive GLB
  const texture = useTexture('/models/night_sky_4k.jpg')
  const groupRef = useRef<THREE.Group>(null)

  // Calculate dynamic brightness - lowered to prevent stars in the JPG from being blindingly white
  const brightness = 0.8 + intensity * 0.5

  useFrame(({ camera }) => {
    if (groupRef.current) {
      // Stay centered on camera - proven to work
      groupRef.current.position.copy(camera.position)
      // Subtle rotation
      groupRef.current.rotation.y += 0.0001
    }
  })

  return (
    <group ref={groupRef}>
      <mesh renderOrder={-1000}>
        {/* Use the exact geometry size that worked in debug */}
        <sphereGeometry args={[150, 32, 32]} />
        <meshBasicMaterial
          map={texture || undefined}
          color={new THREE.Color(brightness, brightness, brightness)}
          side={THREE.BackSide}
          depthWrite={false}
          depthTest={false}
          fog={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

useTexture.preload('/models/starmap_2020_4k.jpg')






