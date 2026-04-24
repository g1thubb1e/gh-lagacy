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
      <div className="absolute top-5 right-5 z-10 px-4 py-3 bg-white/90 rounded-lg text-sm font-sans">
        <button
          onClick={() => setViewMode((prev) => (prev === 'overhead' ? 'shoulder' : 'overhead'))}
          className="font-bold cursor-pointer"
        >
          시점 전환: {viewMode === 'overhead' ? '전체 보기' : '캐릭터 보기'}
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
          shadow-mapSize={[1024, 1024]}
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

        <EffectComposer>
          <Bloom intensity={1.0} luminanceThreshold={0.8} luminanceSmoothing={0.9} />
        </EffectComposer>
        <Stats />
      </Canvas>
    </div>
  );
}
