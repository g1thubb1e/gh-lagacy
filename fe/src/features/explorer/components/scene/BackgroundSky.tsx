import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'

interface BackgroundSkyProps {
  intensity: number;
}

export function BackgroundSky({ intensity }: BackgroundSkyProps) {
  // Use the reliable smaller version for texture extraction
  const { scene } = useGLTF('/models/night_sky_4k.glb')
  const groupRef = useRef<THREE.Group>(null)

  // Extract the main nebula texture from the model
  const texture = useMemo(() => {
    let tex: THREE.Texture | null = null
    scene.traverse((node) => {
      if (!tex && (node as THREE.Mesh).isMesh) {
        const mat = (node as THREE.Mesh).material as THREE.MeshStandardMaterial
        tex = mat.map || mat.emissiveMap
      }
    })
    return tex
  }, [scene])

  // Calculate dynamic brightness
  const brightness = 0.5 + intensity * 1.5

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
          map={texture}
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

useGLTF.preload('/models/night_sky_4k.glb')






