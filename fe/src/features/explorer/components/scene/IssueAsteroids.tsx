import { useRef, useMemo, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export function IssueAsteroids({ count, radius, onCardClick }: { count: number; radius: number; title?: string; onCardClick?: () => void; onPointerOver?: () => void; onPointerOut?: () => void; }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const groupRef = useRef<THREE.Group>(null)
  const { scene } = useGLTF('/models/rocky_Asteroids.glb')
  const [repPos, setRepPos] = useState<THREE.Vector3 | null>(null)

  const { geometry, material } = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null
    let mat: THREE.Material | THREE.Material[] | null = null
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !geo) {
        geo = (child as THREE.Mesh).geometry.clone()
        geo.center()
        mat = ((child as THREE.Mesh).material as THREE.MeshStandardMaterial).clone()
        // Make it silver-blue emissive comet like
        const stdMat = mat as THREE.MeshStandardMaterial;
        stdMat.color = new THREE.Color('#aaaaaa')
        stdMat.emissive = new THREE.Color('#e0f2fe')
        stdMat.emissiveIntensity = 2.5
      }
    })
    return { geometry: geo, material: mat }
  }, [scene])

  useEffect(() => {
    if (!meshRef.current || !geometry) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const isRepresentative = i === 0;
      const angle = isRepresentative
        ? Math.PI * 0.1
        : (i / count) * Math.PI * 2 + Math.random() * 0.5
      const r = isRepresentative
        ? radius
        : radius + (Math.random() - 0.5) * 2
      const y = isRepresentative
        ? 0.5
        : (Math.random() - 0.5) * 2

      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      // smaller than normal asteroids (increased minimum size)
      const scale = isRepresentative ? 0.04 : 0.020 + Math.random() * 0.015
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


  useEffect(() => {
    return () => {
      if (material) {
        (material as THREE.Material).dispose();
      }
    };
  }, [material]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y -= delta * 0.08 // Rotate slightly differently
    }
  })

  if (!geometry) return null

  return (
    <group ref={groupRef}>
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
        <group position={repPos} name="issue-tracker">
        </group>
      )}
    </group>
  )
}

useGLTF.preload('/models/rocky_Asteroids.glb')
