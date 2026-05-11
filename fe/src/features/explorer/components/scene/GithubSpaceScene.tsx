import { Canvas } from '@react-three/fiber'
import { EffectComposer, Bloom, Vignette, SMAA } from '@react-three/postprocessing'
import { Suspense, useRef, useState, useEffect } from 'react'
import { Environment } from '@react-three/drei'
import * as THREE from 'three'

import { BackgroundStars } from './BackgroundStars'
import { RepoPlanet } from './RepoPlanet'
import type { RepoData } from '../../../../types/github'
import { BACKGROUND_STAR_COUNT } from '../../constants/scene'
import { SceneControls } from './SceneControls'
import { Loader, SceneFog, DistantSun } from './SceneEffects'

type SelectedPart = 'planet' | 'commits' | 'prs' | 'issues' | null;

export interface GithubSpaceSceneProps {
  repos: RepoData[];
  activeRepoIdx?: number;
  isSearchMode?: boolean;
  isSceneVisible?: boolean;
  isWarping?: boolean;
  selectedPart?: SelectedPart;
  onSelectPart?: (part: SelectedPart | null) => void;
  onHoverPart?: (part: SelectedPart) => void;
}


export function GithubSpaceScene({ repos, activeRepoIdx = 0, isSearchMode = false, isSceneVisible = false, isWarping = false, selectedPart = null, onSelectPart, onHoverPart }: GithubSpaceSceneProps) {
  const [trackedObject, setTrackedObject] = useState<THREE.Object3D | null>(null);
  const containerRef = useRef<HTMLDivElement>(null)

  // Sync target when selected part becomes null externally
  useEffect(() => {
    if (!selectedPart) {
      setTrackedObject(null);
    }
  }, [selectedPart]);

  // Wrap hover handler to respect global state
  const handleHoverPart = (part: SelectedPart) => {
    if (!isWarping) {
      onHoverPart?.(part);
    }
  };

  // Calculate Stars based on Contributors

  const getRepoPosition = (index: number, total: number): [number, number, number] => {
    if (total === 1) return [0, 0, 0]
    // Line them up
    const offset = (index - (total - 1) / 2) * 12
    return [offset, 0, 0]
  }

  return (
    <div ref={containerRef} className="w-full h-full relative bg-[#16171b] overflow-hidden">

      {/* 2D UI Layer */}
      <div className="absolute inset-0 z-1 pointer-events-none">
      </div>

      <Canvas
        className="absolute inset-0 z-2 pointer-events-auto"
        camera={{ position: [0, 5, 25], fov: 45 }}
        dpr={Math.min(window.devicePixelRatio, 1.5)}
        performance={{ min: 0.5 }}
        // gl 설정 추가 (기본 안티앨리어싱을 끄고 postprocessing에 맡김, 톤 매핑 고정)
        gl={{
          antialias: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          alpha: false
        }}
      >
        <color attach="background" args={['#16171b']} />
        <ambientLight intensity={0.4} />
        <spotLight position={[10, 20, 10]} intensity={1.5} angle={0.3} penumbra={1} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} />
        <directionalLight
          position={[-50, 20, 50]}
          intensity={3}
          color="white"
        />

        <Suspense fallback={<Loader />}>
          <SceneFog isSearchMode={isSearchMode} />
          <SceneControls trackedObject={trackedObject} selectedPart={selectedPart} />

          <BackgroundStars count={BACKGROUND_STAR_COUNT} isWarping={isWarping} />
          <DistantSun />

          {repos.map((repo, idx) => (
            <RepoPlanet
              key={repo.id}
              repo={repo}
              position={getRepoPosition(idx, repos.length)}
              isSceneVisible={isSceneVisible}
              isWarping={isWarping}
              isActiveRepo={idx === activeRepoIdx}
              selectedPart={selectedPart}
              onTrackObject={(obj) => {
                if (idx === activeRepoIdx) setTrackedObject(obj);
              }}
              onClickPart={(part) => {
                if (selectedPart === part && idx === activeRepoIdx) {
                  onSelectPart?.(null);
                } else {
                  onSelectPart?.(part);
                }
              }}
              onHoverPart={handleHoverPart}
            />
          ))}

          <Environment files="/models/hdr_map.hdr" background={false} />
          <EffectComposer enableNormalPass={false} multisampling={0}>
            {/* 인텔 내장 그래픽 + 크롬 가속 충돌(번짐 버그)을 방지하기 위한 안전한 세팅 */}
            <SMAA />
            <Bloom
              luminanceThreshold={0.9}
              luminanceSmoothing={0.1}
              intensity={1.5}
            />
            <Vignette eskil={false} offset={0.1} darkness={1.1} />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  )
}
