import { useRef, useMemo, useState, useEffect } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export function PlanetAsteroidBelt({ count, radius, onCardClick }: { count: number; radius: number; title?: string; onCardClick?: () => void; }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const { scene } = useGLTF('/models/rocky_Asteroids.glb')
  const [repPos, setRepPos] = useState<THREE.Vector3 | null>(null)

  const { geometry, material } = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null
    let mat: THREE.Material | THREE.Material[] | null = null
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !geo) {
        geo = (child as THREE.Mesh).geometry.clone()
        geo.center()
        mat = (child as THREE.Mesh).material
      }
    })
    return { geometry: geo, material: mat }
  }, [scene])

  useEffect(() => {
    if (!meshRef.current || !geometry) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      // For i === 0 (the one with the label), we use a more predictable position
      const isRepresentative = i === 0;
      const angle = isRepresentative
        ? Math.PI * 0.2 // Slightly to the side but predictable
        : (i / count) * Math.PI * 2 + Math.random() * 0.5;

      const r = isRepresentative
        ? radius // Exactly at the belt radius
        : radius + (Math.random() - 0.5) * 4;

      const y = isRepresentative
        ? 0.2 // Slightly above the plane
        : (Math.random() - 0.5) * 0.5;

      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      const scale = isRepresentative ? 0.08 : 0.03 + Math.random() * 0.05
      dummy.scale.set(scale, scale, scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)

      if (isRepresentative) {
        setRepPos(new THREE.Vector3(dummy.position.x, dummy.position.y, dummy.position.z))
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true
    meshRef.current.computeBoundingSphere()
  }, [count, radius, geometry])


  if (!geometry) return null

  return (
    <group>
      <instancedMesh
        key={count}
        ref={meshRef}
        args={[geometry, material || undefined, count]}
        frustumCulled={false}
        onClick={(e) => {
          e.stopPropagation();
          onCardClick?.();
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      />


      {repPos && (
        <group position={repPos} name="pr-tracker">
        </group>
      )}
    </group>
  )
}

useGLTF.preload('/models/rocky_Asteroids.glb')
