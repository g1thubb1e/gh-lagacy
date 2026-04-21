// src/pages/ProfilePage.tsx
import { useState, Suspense, useRef } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrthographicCamera, OrbitControls, Stats } from '@react-three/drei';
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
import useContributionData from '../hooks/useContributionData';

export default function ProfilePage() {
  const [introFinished, setIntroFinished] = useState(false);
  const { data } = useContributionData();
  const characterRef = useRef<THREE.Group>(null);
  const orbitRef = useRef(null);

  return (
    <div className="w-screen h-screen">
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
          {!introFinished && <IntroZoom onFinished={() => setIntroFinished(true)} />}

          <group>
            <Airboard />
            <ContributionGrid dataMatrix={data} offsetX={2.5} />

            <Character initialPosition={[-0.5, 0.15, 0]} positionRef={characterRef} />

            <TechFlag position={[-3.5, 0.15, -3]} label="React" color="#61dafb" />
            <TechFlag position={[-3.0, 0.15, -1]} label="TypeScript" color="#3178c6" />
            <TechFlag position={[-2.5, 0.15, 1]} label="Node.js" color="#68a063" />

            <ProjectBox position={[-3.0, 0.15, 3]} count={5} />
            <StarObject position={[-3.0, 1.2, 3]} />
          </group>

          <DomeStars count={30000} radius={150} sizeMultiplier={4} />
        </Suspense>

        <EffectComposer>
          <Bloom intensity={1.0} luminanceThreshold={0.8} luminanceSmoothing={0.9} />
        </EffectComposer>
        <Stats />
      </Canvas>
    </div>
  );
}
