import { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { AsteroidCard } from './AsteroidCard'

export function IssueAsteroids({ count, radius, title, onCardClick }: { count: number; radius: number; title?: string; onCardClick?: () => void }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const groupRef = useRef<THREE.Group>(null)
  const { scene } = useGLTF('/models/asteroids_pack_rocky_version.glb')
  const [repPos, setRepPos] = useState<THREE.Vector3 | null>(null)

  const { geometry, material } = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null
    let mat: THREE.Material | THREE.Material[] | null = null
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !geo) {
        geo = (child as THREE.Mesh).geometry
        mat = ((child as THREE.Mesh).material as THREE.MeshStandardMaterial).clone()
        // Make it red emissive
        const stdMat = mat as THREE.MeshStandardMaterial;
        stdMat.color = new THREE.Color('#330000')
        stdMat.emissive = new THREE.Color('#0051ffff')
        stdMat.emissiveIntensity = 2.0
      }
    })
    return { geometry: geo, material: mat }
  }, [scene])

  useEffect(() => {
    return () => {
      if (material) {
        if (Array.isArray(material)) {
          material.forEach(m => m.dispose())
        } else {
          material.dispose()
        }
      }
    }
  }, [material])

  useEffect(() => {
    if (!meshRef.current || !geometry) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const r = radius + (Math.random() - 0.5) * 2
      const y = (Math.random() - 0.5) * 2
      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      // smaller than normal asteroids
      const scale = 0.005 + Math.random() * 0.015
      dummy.scale.set(scale, scale, scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)

      if (i === 0) {
        setRepPos(new THREE.Vector3(dummy.position.x, dummy.position.y, dummy.position.z))
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  }, [count, radius, geometry])

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y -= delta * 0.08 // Rotate slightly differently
      groupRef.current.rotation.x += delta * 0.00 //회전축을 돌리고 싶으면 조정
    }
  })

  if (!geometry) return null

  return (
    <group ref={groupRef}>
      <instancedMesh 
        ref={meshRef} 
        args={[geometry, material || undefined, count]} 
        frustumCulled={false} 
        onClick={(e) => {
          e.stopPropagation();
          onCardClick?.();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      />
      {repPos && (
        <group position={repPos} name="issue-tracker">
          {title && onCardClick && <AsteroidCard title={title} onClick={onCardClick} />}
        </group>
      )}
    </group>
  )
}

useGLTF.preload('/models/asteroids_pack_rocky_version.glb')
