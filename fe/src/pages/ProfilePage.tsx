// src/pages/ProfilePage.tsx
import { useState, Suspense, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls, Stats, Preload } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';

import Character from '../components/profile/Character';
import ContributionGrid from '../components/profile/ContributionGrid';
import DomeStars from '../components/common/DomeStars';
import IntroZoom from '../components/profile/IntroZoom';
import Airboard from '../components/profile/Airboard';
import CameraFollow from '../components/profile/CameraFollow';
import TechFlag from '../components/profile/TechFlag';
import ProjectBox from '../components/profile/ProjectBox';
import StarObject from '../components/profile/StarObject';
import useContributionData from '../components/profile/hooks/useContributionData';
import ProfileLoadingOverlay from '../components/profile/ProfileLoadingOverlay';

export default function ProfilePage() {
  const location = useLocation();
  const navigate = useNavigate(); // navigate 함수 가져오기
  // 1. 초기값은 한 번만 읽습니다.
  const [showLoading, setShowLoading] = useState(!!location.state?.showLoading);
  const [zoomStarted, setZoomStarted] = useState(!location.state?.showLoading);
  const [viewMode, setViewMode] = useState<'overhead' | 'shoulder'>('overhead'); // 뷰 모드 상태 추가

  useEffect(() => {
    // 마운트 시점에 딱 한 번만 실행하여 history state 정리
    if (location.state?.showLoading) {
      navigate(location.pathname, {
        replace: true,
        state: { ...location.state, showLoading: false },
      });
    }
  }, []);

  const { data } = useContributionData();
  const characterRef = useRef<THREE.Group>(null);
  const orbitRef = useRef(null);

  return (
    <div className="w-screen h-screen relative bg-[#0a0e1f]">
      {showLoading && (
        <ProfileLoadingOverlay onFadeStart={() => setZoomStarted(true)} onFinished={() => setShowLoading(false)} />
      )}
      <div className="absolute top-5 left-5 z-10 px-4 py-3 bg-white/90 rounded-lg text-sm font-sans leading-relaxed">
        <div className="font-bold mb-1">조작법</div>
        <div>W A S D 또는 방향키로 이동</div>
      </div>
      <div className="fixed top-5 right-5 z-10 flex flex-col items-end gap-2.5">
        {/* 1. 현재 시점 상태 표시기 (HUD 스타일) */}
        <div
          className="px-3.5 py-1.5 bg-black/40 backdrop-blur-md border border-cyan-neon/20 rounded-[2px] flex items-center gap-3 font-mono-jb tracking-wider"
          style={{ boxShadow: 'inset 0 0 10px rgba(0,212,255,0.05)' }}
        >
          <div className="flex flex-col items-end">
            <span className="text-[9px] text-cyan-neon/40 leading-none mb-0.5 font-mono-jb">CAMERA_SYSTEM</span>
            <span className="text-[12px] text-cyan-neon font-bold leading-none">
              {viewMode === 'overhead' ? '전체 시점 모드' : '캐릭터 추적 모드'}
            </span>
          </div>
          {/* 시각적 인디케이터: 시점에 따라 형태 변화 */}
          <div className="w-8 h-8 border border-cyan-neon/30 flex items-center justify-center relative overflow-hidden">
            <div
              className={`w-4 h-4 border-2 border-cyan-neon transition-all duration-500 ${
                viewMode === 'overhead' ? 'scale-100 rotate-0' : 'scale-50 rotate-45 rounded-full'
              }`}
            />
            <div className="absolute inset-0 bg-cyan-neon/5 animate-pulse" />
          </div>
        </div>

        {/* 2. 시점 전환 액션 버튼 */}
        <button
          onClick={(e) => {
            setViewMode((prev) => (prev === 'overhead' ? 'shoulder' : 'overhead'));
            e.currentTarget.blur();
          }}
          className="group relative px-6 py-2.5 bg-[#111520] hover:bg-[#161c2e] border border-cyan-neon/40 text-cyan-neon text-[11px] font-bold tracking-widest overflow-hidden transition-all duration-200 active:scale-95 focus:outline-none"
          style={{ boxShadow: '0 0 15px rgba(0,212,255,0.1)' }}
        >
          {/* 호버 효과 */}
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-cyan-neon/10 to-transparent -translate-x-full group-hover:animate-[login-scan-h_1.5s_infinite]" />

          <span className="relative z-10 flex items-center gap-2">
            <span className="opacity-70 font-mono-jb">〉</span>
            시점 모드 변경
            <span className="text-[14px] leading-none mb-0.5">🔄</span>
          </span>
        </button>
      </div>
      <Canvas
        shadows
        dpr={[1, 1.2]}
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
        <OrbitControls ref={orbitRef} enableRotate={true} enableZoom={true} enablePan={true} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[5, 10, 3]}
          intensity={2.5}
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
          {/* zoomStarted와 상관없이 항상 마운트하여 배경을 미리 렌더링(GPU 예열)합니다. */}
          {/* {!introFinished && <IntroZoom isTriggered={zoomStarted} onFinished={() => setIntroFinished(true)} />} */}

          <group>
            <Airboard />

            {/* 중앙: 캐릭터 */}
            <Character initialPosition={[0, 0.15, 0]} positionRef={characterRef} />

            {/* 상단 (뒤쪽, -z): 깃허브 잔디 */}
            <group position={[0, 0, -3]}>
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
            <StarObject position={[-2, 1.0, 2.5]} />
          </group>

          <DomeStars count={5000} radius={45} sizeMultiplier={4} />
          <Preload all />
        </Suspense>

        <CameraFollow targetRef={characterRef} orbitRef={orbitRef} viewMode={viewMode} isIntroActive={!zoomStarted} />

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
