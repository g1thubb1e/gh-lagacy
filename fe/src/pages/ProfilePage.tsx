// src/pages/ProfilePage.tsx
import { useState, Suspense, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, OrbitControls, Stats, Preload } from '@react-three/drei';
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
  const [showLoading, setShowLoading] = useState(location.state?.showLoading || false);
  const [introFinished, setIntroFinished] = useState(false);
  const { data } = useContributionData();
  const characterRef = useRef<THREE.Group>(null);
  const orbitRef = useRef(null);

  return (
    <div className="w-screen h-screen relative">
      {showLoading && <ProfileLoadingOverlay onFinished={() => setShowLoading(false)} />}
      <div className="absolute top-5 left-5 z-10 px-4 py-3 bg-white/90 rounded-lg text-sm font-sans leading-relaxed">
        <div className="font-bold mb-1">조작법</div>
        <div>W A S D 또는 방향키로 이동</div>
      </div>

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
        <fog attach="fog" args={['#0a0e1f', 30, 80]} />

        <OrthographicCamera makeDefault position={[15, 15, 15]} near={0.1} far={1000} />
        <OrbitControls ref={orbitRef} enableRotate={false} enableZoom={true} enablePan={false} />
        <CameraFollow targetRef={characterRef} orbitRef={orbitRef} />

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
          {!introFinished && !showLoading && <IntroZoom onFinished={() => setIntroFinished(true)} />}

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
            {/* 좌측 (-x): 기술 스택 깃발 3개 */}
            <TechFlag position={[-4, 0.15, -1.5]} label="React" color="#61dafb" />
            <TechFlag position={[-4, 0.15, 0]} label="TypeScript" color="#3178c6" />
            <TechFlag position={[-4, 0.15, 1.5]} label="Node.js" color="#68a063" />
            {/* 우측 (+x): 프로젝트 박스 */}
            <ProjectBox position={[3.5, 0.15, 0]} count={5} />
            {/* 하단 좌측 (-x, +z): 별 */}
            <StarObject position={[-2, 1.0, 2.5]} />
          </group>

          <DomeStars count={5000} radius={45} sizeMultiplier={4} />
          <Preload all />
        </Suspense>

        <EffectComposer>
          <Bloom intensity={1.0} luminanceThreshold={0.8} luminanceSmoothing={0.9} />
        </EffectComposer>
        <Stats />
      </Canvas>
    </div>
  );
}
