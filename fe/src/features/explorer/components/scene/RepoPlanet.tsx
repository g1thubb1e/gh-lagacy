import { useRef, useMemo, useEffect } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import type { RepoData } from '../../../../types/github'
import { SaturnRing } from './SaturnRingProps'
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
  ISSUE_DIVIDER,
  MAX_PLANET_SCALE
} from '../../constants/scene';
import { RingSystem } from './RingSystem';
import { PlanetAsteroidBelt } from './PlanetAsteroidBelt';
import { IssueAsteroids } from './IssueAsteroids';
import { ATMOSPHERE_SHADER } from './shaders';

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues';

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

// ─────────────────────────────────────────────────────────────────────────────
// Procedural Planet Texture Generator
// ─────────────────────────────────────────────────────────────────────────────
function makePlanetTexture(baseColorHex: string): THREE.CanvasTexture {
  const w = 1024, h = 512;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!;

  const baseColor = new THREE.Color(baseColorHex);
  const hsl = { h: 0, s: 0, l: 0 };
  baseColor.getHSL(hsl);

  // Vertical gradient base (pole to equator)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  const c1 = new THREE.Color().setHSL(hsl.h, hsl.s * 0.8, hsl.l * 0.8).getStyle();
  const c2 = new THREE.Color().setHSL(hsl.h, hsl.s, hsl.l).getStyle();
  const c3 = new THREE.Color().setHSL(hsl.h, hsl.s * 1.2, hsl.l * 1.1).getStyle();

  grad.addColorStop(0.00, c1);
  grad.addColorStop(0.20, c2);
  grad.addColorStop(0.50, c3);
  grad.addColorStop(0.80, c2);
  grad.addColorStop(1.00, c1);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Horizontal banding — many fine cloud bands
  for (let i = 0; i < 120; i++) {
    const y = Math.random() * h;
    const thickness = 1 + Math.random() * 4;
    const a = 0.05 + Math.random() * 0.15;
    const hueShift = (Math.random() - 0.5) * 0.1;
    const lightnessShift = (Math.random() - 0.5) * 0.2;

    ctx.fillStyle = `hsla(${hsl.h * 360 + hueShift * 360}, ${hsl.s * 100}%, ${hsl.l * 100 + lightnessShift * 100}%, ${a})`;
    ctx.fillRect(0, y, w, thickness);
  }

  // Brighter highlight bands
  for (let i = 0; i < 15; i++) {
    const y = Math.random() * h;
    const thickness = 2 + Math.random() * 6;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + Math.random() * 0.07})`;
    ctx.fillRect(0, y, w, thickness);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ─────────────────────────────────────────────────────────────────────────────
// Atmosphere Haze Component (Reacts to Sun)
// ─────────────────────────────────────────────────────────────────────────────
const AtmosphereHaze = ({ radius, sunPos }: { radius: number, sunPos: THREE.Vector3 }) => {
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const sunDir = useMemo(() => sunPos.clone().normalize(), [sunPos]);

  const uniforms = useMemo(() => ({
    ...ATMOSPHERE_SHADER.uniforms,
    sunDir: { value: sunDir },
  }), [sunDir]);

  return (
    <mesh scale={[1.03, 1.03, 1.03]}>
      <sphereGeometry args={[radius, 64, 64]} />
      <shaderMaterial
        ref={shaderRef}
        transparent
        depthWrite={false}
        side={THREE.BackSide}
        uniforms={uniforms}
        vertexShader={ATMOSPHERE_SHADER.vertexShader}
        fragmentShader={ATMOSPHERE_SHADER.fragmentShader}
      />
    </mesh>
  );
};

export function RepoPlanet({ repo, position, isSceneVisible = true, isActiveRepo = false, selectedPart = null, onTrackObject, onClickPart, onHoverPart }: RepoPlanetProps) {
  const groupRef = useRef<THREE.Group>(null)
  const planetRef = useRef<THREE.Group>(null)
  const prsRef = useRef<THREE.Group>(null)
  const commitsRef = useRef<THREE.Group>(null)
  const issuesRef = useRef<THREE.Group>(null)

  // Sun position from SceneEffects ([-100, 30, 100])
  const sunPos = useMemo(() => new THREE.Vector3(-100, 30, 100), []);

  useEffect(() => {
    if (isActiveRepo && onTrackObject) {
      if (!selectedPart) {
        onTrackObject(null);
      } else if (selectedPart === 'planet') {
        onTrackObject(planetRef.current);
      } else if (selectedPart === 'commits') {
        onTrackObject(commitsRef.current);
      } else if (selectedPart === 'prs') {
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

  const planetColorHex = useMemo(() => repo.language ? LANGUAGE_COLORS[repo.language] : '#888888', [repo.language]);
  const planetTexture = useMemo(() => makePlanetTexture(planetColorHex), [planetColorHex]);

  const totalPopularity = repo.stargazers_count + repo.forks_count
  const planetScale = Math.min(
    PLANET_BASE_SCALE + (totalPopularity / PLANET_POPULARITY_DIVIDER),
    MAX_PLANET_SCALE
  )

  const scaleFactor = planetScale / PLANET_BASE_SCALE
  const beltRadius = PR_BELT_RADIUS * (1 + (scaleFactor - 1) * 0.15)
  const issueRadius = ISSUE_BELT_RADIUS * (1 + (scaleFactor - 1) * 0.15)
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
          {/* Procedural Planet Sphere */}
          <mesh scale={[planetScale, planetScale, planetScale]}>
            <sphereGeometry args={[1, 64, 64]} />
            <meshStandardMaterial
              map={planetTexture}
              roughness={0.8}
              metalness={0.1}
            />
          </mesh>

          {/* Atmospheric Haze Effect */}
          <AtmosphereHaze radius={planetScale} sunPos={sunPos} />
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
