import { useRef, useMemo, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, Html } from '@react-three/drei'
import * as THREE from 'three'
import type { RepoData } from '../../../types/github'
import { SaturnRing } from './SaturnRingProps'

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues';

import { LANGUAGE_COLORS } from '../constants/colors';
import {
  PLANET_BASE_SCALE,
  PLANET_POPULARITY_DIVIDER,
  PR_BELT_RADIUS,
  PR_ASTEROIDS_MIN,
  PR_ASTEROIDS_MAX,
  PR_DIVIDER,
  ISSUE_BELT_RADIUS,
  ISSUE_ASTEROIDS_MIN,
  ISSUE_ASTEROIDS_MAX,
  ISSUE_DIVIDER
} from '../constants/scene';


interface RepoPlanetProps {
  repo: RepoData;
  position: [number, number, number];
  isSceneVisible?: boolean;
  onClickPart?: (part: SelectedPart, pos: THREE.Vector3) => void;
}

function RingSystem({ isVisible, children }: { isVisible: boolean, children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null)
  const targetVec = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    if (groupRef.current) {
      const targetScale = isVisible ? 1 : 0.001
      // Early out: stop updating matrix when scale is already at target
      if (Math.abs(groupRef.current.scale.x - targetScale) > 0.005) {
        targetVec.set(targetScale, targetScale, targetScale)
        groupRef.current.scale.lerp(targetVec, delta * 5)
      }
    }
  })

  return <group ref={groupRef} scale={0.001}>{children}</group>
}

function AsteroidCard({ title, onClick }: { title: string, onClick: () => void }) {
  const [hovered, setHovered] = useState(false);
  return (
    <Html center distanceFactor={15} zIndexRange={[100, 0]}>
      <div
        onPointerEnter={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerLeave={(e) => { e.stopPropagation(); setHovered(false); document.body.style.cursor = 'auto'; }}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        style={{
          background: hovered ? 'rgba(20, 20, 30, 0.9)' : 'rgba(20, 20, 30, 0.2)',
          backdropFilter: 'blur(4px)',
          border: `1px solid ${hovered ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.1)'}`,
          opacity: hovered ? 1 : 0.4,
          color: 'white',
          padding: '6px 12px',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          transition: 'all 0.3s ease',
          pointerEvents: 'auto',
          userSelect: 'none',
          boxShadow: hovered ? '0 0 15px rgba(255, 255, 255, 0.3)' : 'none',
          transform: 'translateY(-25px)' // float slightly above
        }}
      >
        {title}
      </div>
    </Html>
  )
}

// Sub-component for individual Planet's Asteroid Belt
function PlanetAsteroidBelt({ count, radius, title, onCardClick }: { count: number; radius: number; title?: string; onCardClick?: () => void }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const { scene } = useGLTF('/models/asteroids_pack_rocky_version.glb')
  const [repPos, setRepPos] = useState<THREE.Vector3 | null>(null)

  const { geometry, material } = useMemo(() => {
    let geo: THREE.BufferGeometry | null = null
    let mat: THREE.Material | THREE.Material[] | null = null
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh && !geo) {
        geo = (child as THREE.Mesh).geometry
        mat = (child as THREE.Mesh).material
      }
    })
    return { geometry: geo, material: mat }
  }, [scene])

  useEffect(() => {
    if (!meshRef.current || !geometry) return

    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const r = radius + (Math.random() - 0.5) * 4
      const y = (Math.random() - 0.5) * 0.5
      dummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI)
      const scale = 0.03 + Math.random() * 0.05
      dummy.scale.set(scale, scale, scale)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)

      if (i === 0) {
        setRepPos(new THREE.Vector3(dummy.position.x, dummy.position.y, dummy.position.z))
      }
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  }, [count, radius, geometry])

  if (!geometry) return null

  return (
    <>
      <instancedMesh ref={meshRef} args={[geometry, material || undefined, count]} frustumCulled={false} />
      {repPos && title && onCardClick && (
        <group position={repPos}>
          <AsteroidCard title={title} onClick={onCardClick} />
        </group>
      )}
    </>
  )
}

function IssueAsteroids({ count, radius, title, onCardClick }: { count: number; radius: number; title?: string; onCardClick?: () => void }) {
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
      <instancedMesh ref={meshRef} args={[geometry, material || undefined, count]} frustumCulled={false} />
      {repPos && title && onCardClick && (
        <group position={repPos}>
          <AsteroidCard title={title} onClick={onCardClick} />
        </group>
      )}
    </group>
  )
}

export function RepoPlanet({ repo, position, isSceneVisible = true, onClickPart }: RepoPlanetProps) {
  const groupRef = useRef<THREE.Group>(null)

  const handlePartClick = (part: SelectedPart) => {
    if (onClickPart && groupRef.current) {
      const pos = new THREE.Vector3()
      groupRef.current.getWorldPosition(pos)
      onClickPart(part, pos)
    }
  }

  const { scene: planetScene } = useGLTF('/models/purple_planet.glb')

  const clonedPlanetScene = useMemo(() => {
    const clone = planetScene.clone();
    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        const mat = obj.material.clone() as THREE.MeshStandardMaterial;

        // Only boost emissive slightly if it already has one
        if (mat.emissive && mat.emissive.getHex() !== 0) {
          mat.emissiveIntensity = 1.5;
        }

        // Apply language-specific color
        const langColorHex = repo.language ? LANGUAGE_COLORS[repo.language] : null;
        if (langColorHex) {
          const langColor = new THREE.Color(langColorHex);
          mat.color = langColor.clone(); // base color takes full brightness

          if (mat.emissive && mat.emissive.getHex() !== 0) {
            // IMPORTANT: If we set the emissive to a very bright color (like Yellow), 
            // the emissive intensity (1.5) will cause it to exceed the Bloom threshold (1.2)
            // across the ENTIRE planet surface. This causes the Bloom pass to blur 
            // the entire screen, completely freezing the GPU.
            // Fix: We multiply the emissive color by 0.2 to keep the hue but reduce the luminance.
            mat.emissive = langColor.clone().multiplyScalar(0.5);
          }
        }
        obj.material = mat;
      }
    });
    return clone;
  }, [planetScene, repo.language]);

  // Clean up cloned materials on unmount
  useEffect(() => {
    return () => {
      clonedPlanetScene.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material) {
          obj.material.dispose();
        }
      });
    };
  }, [clonedPlanetScene]);

  const totalPopularity = repo.stargazers_count + repo.forks_count
  const planetScale = PLANET_BASE_SCALE + (totalPopularity / PLANET_POPULARITY_DIVIDER)

  // PR 수에 비례하여 소행성 개수 설정 (최소 5개, 최대 50개로 제한)
  const asteroidCount = Math.min(Math.max(Math.ceil((repo.prs_count || 0) / PR_DIVIDER), PR_ASTEROIDS_MIN), PR_ASTEROIDS_MAX)
  const beltRadius = PR_BELT_RADIUS

  const issueAsteroidCount = Math.min(Math.max(Math.ceil(repo.open_issues_count / ISSUE_DIVIDER), ISSUE_ASTEROIDS_MIN), ISSUE_ASTEROIDS_MAX)
  const issueRadius = ISSUE_BELT_RADIUS

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.05
    }
  })

  return (
    <group
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto'
      }}
    >
      <group ref={groupRef}>
        <group onClick={(e) => { e.stopPropagation(); handlePartClick('planet'); }}>
          <primitive object={clonedPlanetScene} scale={[planetScale, planetScale, planetScale]} />
        </group>
        <RingSystem isVisible={isSceneVisible}>
          <group onClick={(e) => { e.stopPropagation(); handlePartClick('prs'); }}>
            <PlanetAsteroidBelt 
              count={asteroidCount} 
              radius={beltRadius} 
              title={`Pull Requests (${repo.prs_count || 0})`}
              onCardClick={() => handlePartClick('prs')}
            />
          </group>

          <group onClick={(e) => { e.stopPropagation(); handlePartClick('commits'); }}>
            <SaturnRing planetScale={planetScale} commitsCount={repo.commits_count} />
          </group>

          {issueAsteroidCount > 0 && (
            <group onClick={(e) => { e.stopPropagation(); handlePartClick('issues'); }}>
              <IssueAsteroids 
                count={issueAsteroidCount} 
                radius={issueRadius} 
                title={`Issues (${repo.open_issues_count})`}
                onCardClick={() => handlePartClick('issues')}
              />
            </group>
          )}
        </RingSystem>
      </group>

      {/* <Billboard position={[0, planetScale * 2, 0]}>
        <Text
          font="https://cdn.jsdelivr.net/gh/orioncactus/pretendard/packages/pretendard/dist/web/static/woff/Pretendard-Regular.woff"
          fontSize={0.6}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#000"
        >
          {repo.name}
        </Text>
      </Billboard> */}
    </group>
  )
}

useGLTF.preload('/models/asteroids_pack_rocky_version.glb')
useGLTF.preload('/models/purple_planet.glb')
