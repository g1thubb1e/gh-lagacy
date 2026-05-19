import React, { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export function RingSystem({ isVisible, children }: { isVisible: boolean, children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null)
  const targetVec = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    if (groupRef.current) {
      const targetScale = isVisible ? 1 : 0.001
      // Early out: stop updating matrix when scale is already at target
      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.005) {
        targetVec.set(targetScale, targetScale, targetScale)
        const dt = Math.min(delta, 0.1)
        groupRef.current.scale.lerp(targetVec, dt * 5)
      }
    }
  })

  return <group ref={groupRef} scale={0.001}>{children}</group>
}
