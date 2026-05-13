import { useRef, useMemo, useEffect } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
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
  onHoverPart?: (part: SelectedPart | null) => void;
}

import { RingSystem } from './RingSystem';
import { PlanetAsteroidBelt } from './PlanetAsteroidBelt';
import { IssueAsteroids } from './IssueAsteroids';



export function RepoPlanet({ repo, position, isSceneVisible = true, isActiveRepo = false, selectedPart = null, onTrackObject, onClickPart, onHoverPart }: RepoPlanetProps) {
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

  const onPointerOverPart = (e: ThreeEvent<PointerEvent>, part: SelectedPart) => {
    e.stopPropagation();
    onHoverPart?.(part);
    document.body.style.cursor = 'pointer';
  };

  const onPointerOutPart = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHoverPart?.(null);
    document.body.style.cursor = 'auto';
  };

  const onClickPartInternal = (e: ThreeEvent<MouseEvent>, part: SelectedPart) => {
    e.stopPropagation();
    onClickPart?.(part);
  };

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
  // 행성 크기 계산 (최소 0.5, 최대 MAX_PLANET_SCALE)
  const planetScale = Math.min(
    PLANET_BASE_SCALE + (totalPopularity / PLANET_POPULARITY_DIVIDER),
    2 // Hard cap to prevent filling the whole screen
  )

  // 행성 크기에 비례하여 궤도 반경도 확장 (스케일이 커지면 궤도도 함께 밀려남)
  const scaleFactor = planetScale / PLANET_BASE_SCALE
  const beltRadius = PR_BELT_RADIUS * (1 + (scaleFactor - 1) * 0.15)
  const issueRadius = ISSUE_BELT_RADIUS * (1 + (scaleFactor - 1) * 0.15)

  // PR 수에 비례하여 소행성 개수 설정 (최소 5개, 최대 50개로 제한)
  const asteroidCount = Math.min(Math.max(Math.ceil((repo.prs_count || 0) / PR_DIVIDER), PR_ASTEROIDS_MIN), PR_ASTEROIDS_MAX)

  const issueAsteroidCount = Math.min(Math.max(Math.ceil(repo.open_issues_count / ISSUE_DIVIDER), ISSUE_ASTEROIDS_MIN), ISSUE_ASTEROIDS_MAX)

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
        onHoverPart?.(null)
      }}
    >
      <group ref={groupRef}>
        <group
          ref={planetRef}
          onClick={(e) => onClickPartInternal(e, 'planet')}
          onPointerOver={(e) => onPointerOverPart(e, 'planet')}
          onPointerOut={onPointerOutPart}
        >
          <primitive object={clonedPlanetScene} scale={[planetScale, planetScale, planetScale]} />
        </group>
        <RingSystem isVisible={isSceneVisible}>
          <group
            ref={prsRef}
            onClick={(e) => onClickPartInternal(e, 'prs')}
            onPointerOver={(e) => onPointerOverPart(e, 'prs')}
            onPointerOut={onPointerOutPart}
          >
            <PlanetAsteroidBelt
              count={asteroidCount}
              radius={beltRadius}
              onCardClick={() => onClickPart?.('prs')}
            />
          </group>

          <group
            ref={commitsRef}
            onClick={(e) => onClickPartInternal(e, 'commits')}
            onPointerOver={(e) => onPointerOverPart(e, 'commits')}
            onPointerOut={onPointerOutPart}
          >
            <SaturnRing planetScale={planetScale} commitsCount={repo.commits_count} />
          </group>

          {issueAsteroidCount > 0 && (
            <group
              ref={issuesRef}
              onClick={(e) => onClickPartInternal(e, 'issues')}
              onPointerOver={(e) => onPointerOverPart(e, 'issues')}
              onPointerOut={onPointerOutPart}
            >
              <IssueAsteroids
                count={issueAsteroidCount}
                radius={issueRadius}
                onCardClick={() => onClickPart?.('issues')}
              />
            </group>
          )}
        </RingSystem>
      </group>
    </group>
  )
}

useGLTF.preload('/models/asteroids_pack_rocky_version.glb')
useGLTF.preload('/models/purple_planet.glb')
