import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { RepoData } from '../../../../types/github'
import { SaturnRing } from './SaturnRingProps'

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues';

import { LANGUAGE_COLORS } from '../../constants/colors';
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
} from '../../constants/scene';


interface RepoPlanetProps {
  repo: RepoData;
  position: [number, number, number];
  isSceneVisible?: boolean;
  isActiveRepo?: boolean;
  isWarping?: boolean;
  selectedPart?: SelectedPart | null;
  onTrackObject?: (obj: THREE.Object3D | null) => void;
  onClickPart?: (part: SelectedPart) => void;
}

import { RingSystem } from './RingSystem';
import { PlanetAsteroidBelt } from './PlanetAsteroidBelt';
import { IssueAsteroids } from './IssueAsteroids';



export function RepoPlanet({ repo, position, isSceneVisible = true, isWarping = false, isActiveRepo = false, selectedPart = null, onTrackObject, onClickPart }: RepoPlanetProps) {
  const groupRef = useRef<THREE.Group>(null)

  // Refs for tracking
  const planetRef = useRef<THREE.Group>(null)
  const prsRef = useRef<THREE.Group>(null)
  const commitsRef = useRef<THREE.Group>(null)
  const issuesRef = useRef<THREE.Group>(null)

  useEffect(() => {
    if (isActiveRepo && onTrackObject) {
      if (!selectedPart) {
        onTrackObject(null);
      } else if (selectedPart === 'planet') {
        onTrackObject(planetRef.current);
      } else if (selectedPart === 'commits') {
        onTrackObject(commitsRef.current);
      } else if (selectedPart === 'prs') {
        // Find the inner tracker group if possible
        const tracker = prsRef.current?.getObjectByName('pr-tracker') || prsRef.current;
        onTrackObject(tracker || null);
      } else if (selectedPart === 'issues') {
        const tracker = issuesRef.current?.getObjectByName('issue-tracker') || issuesRef.current;
        onTrackObject(tracker || null);
      }
    }
  }, [isActiveRepo, selectedPart, onTrackObject]);

  const handlePartClick = (part: SelectedPart) => {
    if (onClickPart) {
      onClickPart(part)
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
        <group ref={planetRef} onClick={(e) => { e.stopPropagation(); handlePartClick('planet'); }}>
          <primitive object={clonedPlanetScene} scale={[planetScale, planetScale, planetScale]} />
        </group>
        <RingSystem isVisible={isSceneVisible}>
          <group ref={prsRef} onClick={(e) => { e.stopPropagation(); handlePartClick('prs'); }}>
            <PlanetAsteroidBelt
              count={asteroidCount}
              radius={beltRadius}
              title={`Pull Requests (${repo.prs_count || 0})`}
              onCardClick={() => handlePartClick('prs')}
              isVisible={isSceneVisible && !isWarping}
              occludeRef={[planetRef as any]}
            />
          </group>

          <group ref={commitsRef} onClick={(e) => { e.stopPropagation(); handlePartClick('commits'); }}>
            <SaturnRing planetScale={planetScale} commitsCount={repo.commits_count} />
          </group>

          {issueAsteroidCount > 0 && (
            <group ref={issuesRef} onClick={(e) => { e.stopPropagation(); handlePartClick('issues'); }}>
              <IssueAsteroids
                count={issueAsteroidCount}
                radius={issueRadius}
                title={`Issues (${repo.open_issues_count})`}
                onCardClick={() => handlePartClick('issues')}
                isVisible={isSceneVisible && !isWarping}
                occludeRef={[planetRef as any]}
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
