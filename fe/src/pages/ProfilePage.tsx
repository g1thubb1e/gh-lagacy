// src/pages/ProfilePage.tsx

import { useState, Suspense, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { useDevControls } from '../hooks/useDevControls';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls, Stats, Preload } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';

import { Character, CameraFollow } from '../features/profile/components/character';
import { ContributionGrid } from '../features/profile/components/contribution';
import DomeStars from '../components/DomeStars';
import { ProjectBox } from '../features/profile/components/project-box';
import { StarObject, HitboxZone, StarZone } from '../features/profile/components/star';
import useContributionData from '../features/profile/hooks/useContributionData';
import { ProfileLoadingOverlay, PlayerCard, ProfileReadme, CameraCard } from '../features/profile/components/ui';
import useIsMoving from '../features/profile/hooks/useIsMoving';
import Airboard from '../features/profile/components/airboard/Airboard';
import { GRASS_PATCH_HEIGHT } from '../features/profile/constants/scene';
import { MOCK_USER_PROFILE, MOCK_TECH_STACK } from '../features/profile/types/profileMockData';
import { useInteractionKeys } from '../features/profile/hooks/useInteractionKeys';
import { useStarInteractionStore } from '../features/profile/stores/starInteractionStore';
import StarCloseupController from '../features/profile/components/star/StarCloseupController';

export default function ProfilePage() {
  const location = useLocation();
  const navigate = useNavigate(); // navigate 함수 가져오기
  // 1. 초기값은 한 번만 읽습니다.
  const [showLoading, setShowLoading] = useState(!!location.state?.showLoading);
  const [zoomStarted, setZoomStarted] = useState(!location.state?.showLoading);
  const [viewMode, setViewMode] = useState<'overhead' | 'shoulder'>('overhead');

  const handleViewToggle = () => {
    setViewMode((prev) => (prev === 'overhead' ? 'shoulder' : 'overhead'));
  };

  useEffect(() => {
    // 마운트 시점에 딱 한 번만 실행하여 history state 정리
    if (location.state?.showLoading) {
      navigate(location.pathname, {
        replace: true,
        state: { ...location.state, showLoading: false },
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useInteractionKeys();
  // store 액션
  const enterZone = useStarInteractionStore((s) => s.enterZone);
  const exitZone = useStarInteractionStore((s) => s.exitZone);

  const isMoving = useIsMoving();

  const [showReadme, setShowReadme] = useState(false);
  const [isFirstOpen, setIsFirstOpen] = useState(true);
  const idleTimerRef = useRef<number | null>(null);
  const shownBeforeRef = useRef(false);
  const mode = useStarInteractionStore((s) => s.mode);

  useEffect(() => {
    if (isMoving) {
      setShowReadme(false);
      if (idleTimerRef.current) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    } else {
      idleTimerRef.current = window.setTimeout(() => {
        setIsFirstOpen(!shownBeforeRef.current);
        shownBeforeRef.current = true;
        setShowReadme(true);
      }, 500);
    }
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [isMoving]);

  const dev = useDevControls('InteractionZone', {
    posX: { value: -4.4, min: -10, max: 10, step: 0.1 },
    posY: { value: 0.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: 1.8, min: -10, max: 10, step: 0.1 },
    sizeX: { value: 1.5, min: 0.5, max: 8, step: 0.1 },
    sizeY: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    sizeZ: { value: 1.5, min: 0.5, max: 8, step: 0.1 },
  });

  const { ambientIntensity, directionalIntensity } = useDevControls('Lighting', {
    ambientIntensity: { value: 1.5, min: 0, max: 3, step: 0.1 },
    directionalIntensity: { value: 2.5, min: 0, max: 5, step: 0.1 },
  });

  const { data } = useContributionData();
  const characterRef = useRef<THREE.Group>(null);
  const orbitRef = useRef(null);

  return (
    <div className="w-screen h-screen relative bg-[#0a0e1f]">
      {/* 좌측 — PlayerCard + (정지 시) ProfileReadme */}
      <div className="fixed top-5 left-5 z-50 flex flex-col gap-2">
        <PlayerCard user={MOCK_USER_PROFILE} isMoving={isMoving} />
        {showReadme && mode !== 'closeup' && (
          <ProfileReadme user={MOCK_USER_PROFILE} techStack={MOCK_TECH_STACK} isFirstOpen={isFirstOpen} />
        )}
      </div>

      {/* 우상단 — CameraCard (KeyHints 포함) */}
      <div className="fixed top-5 right-5 z-50 flex flex-col items-end gap-2">
        <CameraCard viewMode={viewMode} onToggle={handleViewToggle} />
      </div>

      {showLoading && (
        <ProfileLoadingOverlay onFadeStart={() => setZoomStarted(true)} onFinished={() => setShowLoading(false)} />
      )}
      <Canvas
        shadows
        dpr={[1, 1.5]}
        performance={{ min: 0.5 }}
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'default',
        }}
      >
        <color attach="background" args={['#0a0e1f']} />
        <fog attach="fog" args={['#0a0e1f', 40, 90]} />
        <PerspectiveCamera makeDefault position={[0, 120, 60]} fov={50} near={0.1} far={1000} />
        <OrbitControls
          ref={orbitRef}
          enabled={mode !== 'closeup'}
          enableRotate={mode !== 'closeup'}
          enableZoom={mode !== 'closeup'}
          enablePan={mode !== 'closeup'}
        />{' '}
        <ambientLight intensity={ambientIntensity} />
        <directionalLight
          position={[5, 10, 3]}
          intensity={directionalIntensity}
          castShadow
          shadow-mapSize={[512, 512]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={6}
          shadow-camera-bottom={-6}
          shadow-bias={-0.0001}
        />
        <directionalLight position={[-5, 8, -5]} intensity={0.5} color="#a0c4ff" />
        <hemisphereLight args={['#4477ff', '#1a1a2e', 0.4]} />
        <Suspense fallback={null}>
          <group>
            <Airboard neonStyle="cyan-only" />

            {/* 중앙: 캐릭터 */}
            <Character initialPosition={[0, 0.15, 0]} positionRef={characterRef} />

            {/* 상단 (뒤쪽, -z): 깃허브 잔디 */}
            <group position={[0, GRASS_PATCH_HEIGHT, -3]}>
              <ContributionGrid dataMatrix={data} offsetX={0} />
            </group>
            {/* 망원경 자리 - 추후 Telescope 컴포넌트로 교체 */}
            <mesh position={[2, 0.5, -1.5]} castShadow>
              <cylinderGeometry args={[0.2, 0.4, 1, 16]} />
              <meshStandardMaterial color="#888" metalness={0.8} roughness={0.3} />
            </mesh>

            {/* 우측 (+x): 프로젝트 박스 */}
            <ProjectBox position={[3.5, 0.15, 0]} count={5} />
            {/* 하단 좌측 (-x, +z): 별 */}
            <StarObject characterRef={characterRef} />

            <HitboxZone
              position={[dev.posX, dev.posY, dev.posZ]}
              size={[dev.sizeX, dev.sizeY, dev.sizeZ]}
              characterRef={characterRef}
              onEnter={enterZone}
              onExit={exitZone}
              debug={false}
            />

            <StarZone position={[dev.posX, 0.15, dev.posZ]} size={[dev.sizeX, dev.sizeZ]} />
          </group>

          <DomeStars count={5000} radius={45} sizeMultiplier={4} />
          <Preload all />
        </Suspense>
        <CameraFollow targetRef={characterRef} orbitRef={orbitRef} viewMode={viewMode} isIntroActive={!zoomStarted} />
        <StarCloseupController />
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={1.0}
            luminanceThreshold={0.8}
            luminanceSmoothing={0.9}
            mipmapBlur={true}
            resolutionX={256}
            resolutionY={256}
          />
        </EffectComposer>
        <Stats />
      </Canvas>
    </div>
  );
}
