import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { R3F_FONTS } from '../../../../constants/font';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import RepoListLabel from './RepoListLabel';
import RepoListCloseupBox from './RepoListCloseupBox';
import BoardProp from './BoardProp';

import CollisionBox from '../CollisionBox';
import type { Repository } from '../../types/profile';

interface RepoListObjectProps {
  position?: [number, number, number];
  repos?: Repository[];
}

const PANEL_W = 1.1;
const PANEL_H = 1.5;
const PANEL_D = 0.04;
const CYAN = '#00ffff';

export default function RepoListObject({
  position,
  repos,
}: RepoListObjectProps) {
  const dev = useDevControls('RepoListObject', {
    posX: { value: 3.1, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: 1.7, min: -10, max: 10, step: 0.1 },
    rotY: { value: -2, min: -Math.PI, max: Math.PI, step: 0.01 },
  });

  const collisionDev = useDevControls('RepoListObject Collision', {
    sizeX: { value: 0.65, min: 0.1, max: 5, step: 0.05 },
    sizeY: { value: 1.5, min: 0.1, max: 5, step: 0.05 },
    sizeZ: { value: 1.4, min: 0.1, max: 5, step: 0.05 },
    offsetX: { value: -0.15, min: -2, max: 2, step: 0.05 },
    offsetY: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetZ: { value: 0, min: -2, max: 2, step: 0.05 },
    debug: { value: true },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];
  const finalRotation: [number, number, number] = [0, dev.rotY, 0];

  const outerGroupRef = useRef<THREE.Group>(null);
  const bobGroupRef = useRef<THREE.Group>(null);
  const panelMeshRef = useRef<THREE.Mesh>(null);
  const edgeMatRef = useRef<THREE.LineBasicMaterial>(null);

  const mode = useRepoListInteractionStore((s) => s.mode);
  const setRepoListWorldPosition = useRepoListInteractionStore((s) => s.setRepoListWorldPosition);
  const isCloseupReady = useRepoListInteractionStore((s) => s.isCloseupReady);

  const [isContentLoaded, setIsContentLoaded] = useState(false);

  // closeup ready → 0.5초 후 HTML 표시 (추후 API 응답 시점으로 교체 가능)
  useEffect(() => {
    if (isCloseupReady && mode === 'closeup') {
      const timer = setTimeout(() => setIsContentLoaded(true), 500);
      return () => clearTimeout(timer);
    } else {
      setIsContentLoaded(false);
    }
  }, [isCloseupReady, mode]);

  const isInZone = mode === 'inZone';
  const isCloseup = mode === 'closeup';
  const showLabel = mode === 'inZone';

  useEffect(() => {
    if (outerGroupRef.current) {
      const pos = new THREE.Vector3();
      outerGroupRef.current.getWorldPosition(pos);
      setRepoListWorldPosition(pos);
    }
  }, [finalPosition, setRepoListWorldPosition]);

  // zone 진입 시 패널 밝아짐, closeup 시 흐려짐
  useEffect(() => {
    if (!panelMeshRef.current) return;
    const mat = panelMeshRef.current.material as THREE.MeshBasicMaterial;
    if (isCloseup) {
      mat.color.set('#001520');
      mat.opacity = 0.25;  // closeup일 땐 살짝만 보임
    } else if (isInZone) {
      mat.color.set('#002828');
      mat.opacity = 0.85;
    } else {
      mat.color.set('#001520');
      mat.opacity = 0.65;
    }
  }, [isInZone, isCloseup]);

  // 홀로그램 깜빡임 (외곽선 opacity 미세 변동)
  useFrame(({ clock }) => {
    if (edgeMatRef.current) {
      // 0.7 ~ 1.0 사이로 미세하게 깜빡임
      edgeMatRef.current.opacity = 0.85 + Math.sin(clock.elapsedTime * 2.5) * 0.15;
    }
  });

  const showLoadingScreen = mode === 'closeup' && isCloseupReady && !isContentLoaded;


  return (
    <>
      <group ref={outerGroupRef} position={finalPosition} rotation={finalRotation}>
        <BoardProp />

        <group ref={bobGroupRef} rotation={[0, Math.PI * 0.15, 0]}>
          {/* 패널 본체 */}
          <mesh ref={panelMeshRef}>
            <boxGeometry args={[PANEL_W, PANEL_H, PANEL_D]} />
            <meshBasicMaterial color="#001520" transparent opacity={0.65} depthWrite={false} />
          </mesh>

          {/* 시안 외곽선 */}
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(PANEL_W, PANEL_H, PANEL_D)]} />
            <lineBasicMaterial ref={edgeMatRef} color={CYAN} toneMapped={false} transparent />
          </lineSegments>



          {/* 상단 헤더 강조 바 */}
          <mesh position={[0, PANEL_H / 2 - 0.12, PANEL_D / 2 + 0.001]}>
            <planeGeometry args={[PANEL_W * 0.9, 0.018]} />
            <meshBasicMaterial color={CYAN} transparent opacity={0.5} />
          </mesh>

          {/* 코너 마커 (4개) */}
          {[
            [-PANEL_W / 2 + 0.06, PANEL_H / 2 - 0.06],
            [PANEL_W / 2 - 0.06, PANEL_H / 2 - 0.06],
            [-PANEL_W / 2 + 0.06, -PANEL_H / 2 + 0.06],
            [PANEL_W / 2 - 0.06, -PANEL_H / 2 + 0.06],
          ].map(([cx, cy], i) => (
            <mesh key={i} position={[cx, cy, PANEL_D / 2 + 0.002]}>
              <planeGeometry args={[0.06, 0.006]} />
              <meshBasicMaterial color={CYAN} transparent opacity={0.9} />
            </mesh>
          ))}
          {/* 시안 외곽선 */}
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(PANEL_W, PANEL_H, PANEL_D)]} />
            <lineBasicMaterial ref={edgeMatRef} color={CYAN} toneMapped={false} transparent />
          </lineSegments>

          {/* 로딩 화면 (closeup 진입 후 컨텐츠 로드 전까지) */}
          <group visible={showLoadingScreen}>
            {/* 쌓인 상자 3개 (와이어프레임) */}
            <group position={[0, 0.15, PANEL_D / 2 + 0.01]}>
              {/* 맨 아래 상자 */}
              <lineSegments position={[0, -0.18, 0]}>
                <edgesGeometry args={[new THREE.BoxGeometry(0.32, 0.18, 0.001)]} />
                <lineBasicMaterial color={CYAN} toneMapped={false} transparent opacity={0.9} />
              </lineSegments>
              {/* 중간 상자 (살짝 왼쪽으로) */}
              <lineSegments position={[-0.04, 0, 0]}>
                <edgesGeometry args={[new THREE.BoxGeometry(0.28, 0.16, 0.001)]} />
                <lineBasicMaterial color={CYAN} toneMapped={false} transparent opacity={0.9} />
              </lineSegments>
              {/* 맨 위 상자 (살짝 오른쪽으로) */}
              <lineSegments position={[0.05, 0.16, 0]}>
                <edgesGeometry args={[new THREE.BoxGeometry(0.24, 0.14, 0.001)]} />
                <lineBasicMaterial color={CYAN} toneMapped={false} transparent opacity={0.9} />
              </lineSegments>
            </group>

            {/* 로딩 텍스트 */}
            <Text
              font={R3F_FONTS.pixelKrSmall}
              position={[0, -0.25, PANEL_D / 2 + 0.01]}
              fontSize={0.07}
              color={CYAN}
              anchorX="center"
              anchorY="middle"
            >
              {'> 레포 리스트 불러오는중...'}
            </Text>
          </group>
        </group>

        <group visible={showLabel}>
          <RepoListLabel position={[0, 0, 0]} labelName="내 레포 목록" active={showLabel} showPressE={isInZone} />
        </group>

        {mode === 'closeup' && repos && <RepoListCloseupBox repos={repos} isContentLoaded={isContentLoaded} />}
      </group>
      <CollisionBox
        position={[
          finalPosition[0] + collisionDev.offsetX,
          finalPosition[1] + collisionDev.offsetY,
          finalPosition[2] + collisionDev.offsetZ,
        ]}
        size={[collisionDev.sizeX, collisionDev.sizeY, collisionDev.sizeZ]}
        debug={collisionDev.debug}
      />
    </>
  );
}
