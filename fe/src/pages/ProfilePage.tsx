// src/pages/ProfilePage.tsx

import { useState, Suspense, useRef, useEffect, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { useDevControls } from '../hooks/useDevControls';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls, Preload } from '@react-three/drei';
import { EffectComposer, Bloom, Outline } from '@react-three/postprocessing';
import { useOutlineStore } from '../features/profile/stores/outlineStore';

import { Character, CameraFollow, CharacterOodi } from '../features/profile/components/character';
import { ContributionGrid, GridWalkCameraController } from '../features/profile/components/contribution';
import { useGridWalkInteractionStore } from '../features/profile/stores/gridWalkInteractionStore';
import DomeStars from '../components/DomeStars';
import { ProjectBox } from '../features/profile/components/project-box';
import { ObserveDesk, TelescopeTransition, TelescopeConfirmModal, TelescopeCameraTransition } from '../features/profile/components/observeDesk';
import { StarObject, HitboxZone, StarZone } from '../features/profile/components/star';
import { RepoListObject, RepoListCloseupController } from '../features/profile/components/repoList';
import { ComputerObject, ComputerCloseupController, ComputerCloseupScreen } from '../features/profile/components/computer';
import { KioskObject, KioskCloseupController } from '../features/profile/components/kiosk';
import useContributionData from '../features/profile/hooks/useContributionData';
import { IntroOverlay, ReturnToast, PlayerCard, ProfileReadme, CameraCard } from '../features/profile/components/ui';
import CollisionBox from '../features/profile/components/CollisionBox';
import { TechStackOnboardingModal } from '../features/profile/components/techstack/components/TechStackOnboardingModal';
import { hasLoggedInBefore, markLoggedIn } from '../features/profile/utils/loginHistory';
import useIsMoving from '../features/profile/hooks/useIsMoving';
import Airboard from '../features/profile/components/airboard/Airboard';
import { usePrefetchTechStacks, useMyTechStacks } from '../features/profile/components/techstack/hooks/useTechStackQueries';
import { useInteractionKeys } from '../features/profile/hooks/useInteractionKeys';
import { useAiPanel } from '../features/aiChat/hooks/useAiPanel';
import { useStarInteractionStore } from '../features/profile/stores/starInteractionStore';
import { useRepoListInteractionStore } from '../features/profile/stores/repoListInteractionStore';
import { useComputerInteractionStore } from '../features/profile/stores/computerInteractionStore';
import { useKioskInteractionStore } from '../features/profile/stores/kioskInteractionStore';
import { useWinterThemeStore } from '../features/profile/stores/winterThemeStore';
import StarCloseupController from '../features/profile/components/star/StarCloseupController';
import SceneReadyGate from '../features/profile/components/SceneReadyGate';
import { useMyProfile, useMyMostPopularRepository, useMyRepositories, useMyContributionCalendar } from '../features/profile/hooks/useProfile';
import { dateToMatrixPosition } from '../features/profile/utils/contributionMatrix';
import { calculateContributionStats } from '../features/profile/utils/contributionStats';
import type { MyProfile } from '../features/profile/types/profile';
import type { Stack } from '../features/profile/components/techstack/types/techStackTypes';
import { useTelescopeInteractionStore } from '../features/profile/stores/telescopeInteractionStore';

function GlobalOutline() {
  const selectedMeshes = useOutlineStore((s) => s.selectedMeshes);
  return (
    <Outline
      selection={selectedMeshes}
      visibleEdgeColor={0x00ffff}
      hiddenEdgeColor={0x00ffff}
      edgeStrength={100}
      pulseSpeed={0}
      width={1000}
    />
  );
}


function ModeAwareOrbitControls({ orbitRef }: { orbitRef: any }) {
  const starMode = useStarInteractionStore((s) => s.mode);
  const repoMode = useRepoListInteractionStore((s) => s.mode);
  const computerMode = useComputerInteractionStore((s) => s.mode);
  const kioskMode = useKioskInteractionStore((s) => s.mode);
  const walkMode = useGridWalkInteractionStore((s) => s.mode);
  const telescopeMode = useTelescopeInteractionStore((s) => s.mode); // 추가
  const isCloseup =
    starMode === 'closeup' ||
    repoMode === 'closeup' ||
    computerMode === 'closeup' ||
    kioskMode === 'closeup' ||
    walkMode === 'walking' ||
    walkMode === 'transitioning' ||
    telescopeMode === 'transitioning'; // 추가
  return (
    <OrbitControls
      ref={orbitRef}
      enabled={!isCloseup}
      enableRotate={!isCloseup}
      enableZoom={!isCloseup}
      enablePan={!isCloseup}
    />
  );
}

function ReadmePanel({ showReadme, isFirstOpen, user, techStack }: { showReadme: boolean; isFirstOpen: boolean; user: MyProfile; techStack: Stack[]; }) {
  const starMode = useStarInteractionStore((s) => s.mode);
  const repoMode = useRepoListInteractionStore((s) => s.mode);
  const computerMode = useComputerInteractionStore((s) => s.mode);
  const kioskMode = useKioskInteractionStore((s) => s.mode);
  const walkMode = useGridWalkInteractionStore((s) => s.mode);
  if (
    !showReadme ||
    starMode === 'closeup' ||
    repoMode === 'closeup' ||
    computerMode === 'closeup' ||
    kioskMode === 'closeup' ||
    walkMode === 'walking' ||
    walkMode === 'transitioning'
  ) return null;
  return <ProfileReadme user={user} techStack={techStack} isFirstOpen={isFirstOpen} />;
}

export default function ProfilePage() {
  const { data: profile } = useMyProfile();
  const { data: topRepo } = useMyMostPopularRepository();
  const { data: repoPage } = useMyRepositories(0, 100);
  const username = profile?.username ?? '';
  const isWinter = useWinterThemeStore((s) => s.isWinter);

  const starMode = useStarInteractionStore((s) => s.mode);
  const repoListMode = useRepoListInteractionStore((s) => s.mode);
  const computerMode = useComputerInteractionStore((s) => s.mode);
  const kioskMode = useKioskInteractionStore((s) => s.mode);
  const walkMode = useGridWalkInteractionStore((s) => s.mode);
  const isAnyCloseup =
    starMode === 'closeup' ||
    repoListMode === 'closeup' ||
    computerMode === 'closeup' ||
    kioskMode === 'closeup' ||
    walkMode === 'walking' ||
    walkMode === 'transitioning';

  const { data: calendar } = useMyContributionCalendar();
  const highlightCell = useMemo(() => {
    const stats = calculateContributionStats(calendar);
    if (!stats.peakDay) return null;
    return dateToMatrixPosition(stats.peakDay.date);
  }, [calendar]);

  // 마운트 1회만 캡처 (이후 markLoggedIn 호출 영향 받지 않음)
  // username이 로딩 전(빈 값)일 수 있으므로 effect에서 처리
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  const [hasCheckedLogin, setHasCheckedLogin] = useState(false);

  useEffect(() => {
    if (username && !hasCheckedLogin) {
      setIsFirstLogin(!hasLoggedInBefore(username));
      setHasCheckedLogin(true);
    }
  }, [username, hasCheckedLogin]);

  const [sceneReady, setSceneReady] = useState(false);

  // 씬 준비 전에는 오버레이 모두 숨김 — sceneReady 후 useEffect에서 띄움
  const [showIntro, setShowIntro] = useState(false);
  const [showReturnToast, setShowReturnToast] = useState(false);
  const [showTechStackModal, setShowTechStackModal] = useState(false);
  const [introZoomDone, setIntroZoomDone] = useState(false);

  useEffect(() => {
    if (introZoomDone && isFirstLogin) setShowTechStackModal(true);
  }, [introZoomDone, isFirstLogin]);

  const [zoomStarted, setZoomStarted] = useState(false);

  const handleSceneReady = useCallback(() => setSceneReady(true), []);

  useEffect(() => {
    if (!sceneReady || !hasCheckedLogin) return;
    if (isFirstLogin) setShowIntro(true);
    else setShowReturnToast(true);
  }, [sceneReady, hasCheckedLogin, isFirstLogin]);

  const [viewMode, setViewMode] = useState<'overhead' | 'shoulder'>('overhead');

  const handleViewToggle = () => {
    setViewMode((prev) => (prev === 'overhead' ? 'shoulder' : 'overhead'));
  };

  useInteractionKeys();
  const { isOpen: isAiOpen } = useAiPanel();

  usePrefetchTechStacks(showIntro);
  const { data: myStacks = [] } = useMyTechStacks();

  // Star store 액션
  const enterZone = useStarInteractionStore((s) => s.enterZone);
  const exitZone = useStarInteractionStore((s) => s.exitZone);

  const enterRepoListZone = useRepoListInteractionStore((s) => s.enterZone);
  const exitRepoListZone = useRepoListInteractionStore((s) => s.exitZone);

  const enterKioskZone = useKioskInteractionStore((s) => s.enterZone);
  const exitKioskZone = useKioskInteractionStore((s) => s.exitZone);


  const isMoving = useIsMoving();

  const [showReadme, setShowReadme] = useState(false);
  const [isFirstOpen, setIsFirstOpen] = useState(true);
  const idleTimerRef = useRef<number | null>(null);
  const shownBeforeRef = useRef(false);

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

  const kioskDev = useDevControls('KioskZone', {
    posX: { value: 3.5, min: -10, max: 10, step: 0.1 },
    posY: { value: 0.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: -2.3, min: -10, max: 10, step: 0.1 },
    sizeX: { value: 1.7, min: 0.5, max: 8, step: 0.1 },
    sizeY: { value: 2.0, min: 0.5, max: 5, step: 0.1 },
    sizeZ: { value: 2.0, min: 0.5, max: 8, step: 0.1 },
    debug: { value: false },
  });

  const repoListDev = useDevControls('RepoListZone', {
    posX: { value: 3.0, min: -10, max: 10, step: 0.1 },
    posY: { value: 0.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: 2.3, min: -10, max: 10, step: 0.1 },
    sizeX: { value: 2.2, min: 0.5, max: 8, step: 0.1 },
    sizeY: { value: 1.5, min: 0.5, max: 5, step: 0.1 },
    sizeZ: { value: 2.6, min: 0.5, max: 8, step: 0.1 },
  });
  const grassCollisionDev = useDevControls('Grass Patch Collision', {
    sizeX: { value: 5.0, min: 0.1, max: 10, step: 0.05 },
    sizeY: { value: 1.0, min: 0.1, max: 5, step: 0.05 },
    sizeZ: { value: 1.6, min: 0.1, max: 5, step: 0.05 },
    offsetX: { value: 0, min: -3, max: 3, step: 0.05 },
    offsetY: { value: 0.09, min: -2, max: 2, step: 0.05 },
    offsetZ: { value: 0, min: -3, max: 3, step: 0.05 },
    debug: { value: false },
  });

  const { ambientIntensity, directionalIntensity } = useDevControls('Lighting', {
    ambientIntensity: { value: 1.2, min: 0, max: 3, step: 0.1 },
    directionalIntensity: { value: 1.2, min: 0, max: 5, step: 0.1 },
  });

  const { data } = useContributionData();
  const characterRef = useRef<THREE.Group>(null);
  const characterOodiRef = useRef<THREE.Group>(null);
  const orbitRef = useRef(null);

  if (!profile) {
    return <div className="w-screen h-screen relative bg-[#0a0e1f]" />;
  }
  return (
    <div className="w-screen h-screen relative bg-[#0a0e1f]">
      {!isAnyCloseup && (
        <>
          {/* 좌측 — PlayerCard + (정지 시) ProfileReadme */}
          <div className="fixed top-5 left-5 z-50 flex flex-col gap-2">
            <PlayerCard user={profile} />
            <ReadmePanel showReadme={showReadme} isFirstOpen={isFirstOpen} user={profile} techStack={myStacks} />
          </div>
          {/* 우상단 — CameraCard (KeyHints 포함) */}
          <div className="fixed top-5 right-5 z-50 flex flex-col items-end gap-2">
            <CameraCard viewMode={viewMode} onToggle={handleViewToggle} />
          </div>
        </>
      )}
      {showIntro && (
        <IntroOverlay
          username={username}
          onFadeStart={() => setZoomStarted(true)}
          onFinished={() => {
            setShowIntro(false);
            markLoggedIn(username);
          }}
        />
      )}
      {showReturnToast && (
        <ReturnToast
          username={username}
          onFadeStart={() => setZoomStarted(true)}
          onFinished={() => setShowReturnToast(false)}
        />
      )}
      {/* 망원경 진입 전환 오버레이 — Canvas 바깥(DOM) */}
      <TelescopeTransition />
      <TelescopeConfirmModal username={username} />

      {showTechStackModal && (
        <TechStackOnboardingModal
          username={username}
          onClose={() => setShowTechStackModal(false)}
        />
      )}

      <ComputerCloseupScreen />

      {(walkMode === 'walking' || walkMode === 'transitioning') && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex gap-3 pointer-events-none z-50">
          <div className="flex items-center gap-2 bg-black/60 text-white/80 text-xs px-3 py-2 rounded-lg backdrop-blur-sm border border-white/10">
            <span className="font-mono bg-white/20 px-1.5 py-0.5 rounded text-[10px]">W A S D</span>
            <span>이동</span>
          </div>
          <div className="flex items-center gap-2 bg-black/60 text-white/80 text-xs px-3 py-2 rounded-lg backdrop-blur-sm border border-white/10">
            <span className="font-mono bg-white/20 px-1.5 py-0.5 rounded text-[10px]">ESC</span>
            <span>돌아가기</span>
          </div>
        </div>
      )}

      <Canvas
        shadows="basic"
        dpr={isAiOpen ? [1, 1] : [1, 1.5]}
        frameloop={isAiOpen ? "demand" : "always"}
        performance={{ min: 0.5 }}
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'default',
        }}
      >
        <color attach="background" args={['#0a0e1f']} />
        <fog attach="fog" args={['#0a0e1f', 40, 90]} />
        <SceneReadyGate onReady={handleSceneReady} />
        <PerspectiveCamera makeDefault position={[0, 120, 60]} fov={50} near={0.1} far={1000} />
        <ModeAwareOrbitControls orbitRef={orbitRef} />
        <TelescopeCameraTransition />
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
            <CollisionBox position={[0, 0.5, -6.25]} size={[13, 2, 0.5]} /> {/* 뒤 (-z) */}
            <CollisionBox position={[0, 0.5, 6.25]} size={[13, 2, 0.5]} />  {/* 앞 (+z) */}
            <CollisionBox position={[-6.25, 0.5, 0]} size={[0.5, 2, 13]} /> {/* 좌 (-x) */}
            <CollisionBox position={[6.25, 0.5, 0]} size={[0.5, 2, 13]} />  {/* 우 (+x) */}
            {/* 중앙: 캐릭터 */}
            <Character initialPosition={[0, 0.15, 0]} positionRef={characterRef} />

            {/* 상단 (뒤쪽, -z): 깃허브 잔디 */}
            <group position={[2, 0.21, -4]}>
              <ContributionGrid dataMatrix={data} offsetX={0} isWinter={isWinter} highlightCell={highlightCell} />
              <CharacterOodi
                characterRef={characterOodiRef}
                offsetX={0}
                visible={walkMode === 'walking' || walkMode === 'transitioning'}
              />
              <GridWalkCameraController characterRef={characterOodiRef} orbitRef={orbitRef} />
            </group>
            <CollisionBox
              position={[2 + grassCollisionDev.offsetX, 0.21 + grassCollisionDev.offsetY, -4 + grassCollisionDev.offsetZ]}
              size={[grassCollisionDev.sizeX, grassCollisionDev.sizeY, grassCollisionDev.sizeZ]}
              debug={grassCollisionDev.debug}
            />
            {/* 망원경 책상 (observeDesk) — telescope = 우주 씬 진입점 */}
            <ObserveDesk
              position={[-4, 0, -3.9]}
              centerpiece="orrery"
              characterRef={characterRef}
            />

            {/* 우측 (+x): 프로젝트 박스 */}
            <ProjectBox position={[3.5, 0.15, 0]} count={repoPage?.content?.length ?? 0} />

            {/* 하단 좌측 (-x, +z): 별 */}
            {topRepo && <StarObject characterRef={characterRef} repo={topRepo} />}

            <HitboxZone
              position={[dev.posX, dev.posY, dev.posZ]}
              size={[dev.sizeX, dev.sizeY, dev.sizeZ]}
              characterRef={characterRef}
              onEnter={enterZone}
              onExit={exitZone}
              debug={false}
            />

            <HitboxZone
              position={[repoListDev.posX, repoListDev.posY, repoListDev.posZ]}
              size={[repoListDev.sizeX, repoListDev.sizeY, repoListDev.sizeZ]}
              characterRef={characterRef}
              onEnter={enterRepoListZone}
              onExit={exitRepoListZone}
              debug={false}
            />
            <StarZone position={[dev.posX, 0.15, dev.posZ]} size={[dev.sizeX, dev.sizeZ]} />

            {/* 우측 후방 (+x, -z): 레포 리스트 */}
            <RepoListObject repos={repoPage?.content} />

            {/* RepoList 반대편: 컴퓨터 오브젝트 */}
            <ComputerObject characterRef={characterRef} />

            {/* 키오스크 — 기여 통계 */}
            <KioskObject characterRef={characterRef} />
            <HitboxZone
              position={[kioskDev.posX, kioskDev.posY, kioskDev.posZ]}
              size={[kioskDev.sizeX, kioskDev.sizeY, kioskDev.sizeZ]}
              characterRef={characterRef}
              onEnter={enterKioskZone}
              onExit={exitKioskZone}
              debug={kioskDev.debug}
            />
          </group>

          <DomeStars count={5000} radius={45} sizeMultiplier={4} />
          <Preload all />
        </Suspense>
        <CameraFollow targetRef={characterRef} orbitRef={orbitRef} viewMode={viewMode} isIntroActive={!zoomStarted} onIntroTransitionEnd={() => setIntroZoomDone(true)} />
        <StarCloseupController />
        <RepoListCloseupController />
        <ComputerCloseupController />
        <KioskCloseupController />
        <EffectComposer multisampling={0} autoClear={false}>
          <Bloom
            intensity={1.0}
            luminanceThreshold={0.8}
            luminanceSmoothing={0.9}
            mipmapBlur={true}
            resolutionX={256}
            resolutionY={256}
          />
          <GlobalOutline />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
