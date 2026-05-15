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

interface Repo {
  name: string;
  description: string;
  url: string;
  language: string;
  stars: number;
  lastCommitAt: string;
  createdAt: string;
}

interface RepoListObjectProps {
  position?: [number, number, number];
  repos?: Repo[];
}

const MOCK_REPOS: Repo[] = [
  {
    name: 'awesome-3d-portfolio',
    description: 'Interactive 3D GitHub profile visualization with space theme',
    url: 'https://github.com',
    language: 'TypeScript',
    stars: 312,
    lastCommitAt: '2026-04-28T14:32:00Z',
    createdAt: '2024-01-15T09:00:00Z',
  },
  {
    name: 'react-cosmos',
    description: 'A sandbox for developing React components in isolation',
    url: 'https://github.com',
    language: 'TypeScript',
    stars: 128,
    lastCommitAt: '2026-03-15T10:20:00Z',
    createdAt: '2023-06-20T08:00:00Z',
  },
  {
    name: 'algorithm-solutions',
    description: 'Collection of algorithm problems and solutions in multiple languages',
    url: 'https://github.com',
    language: 'Python',
    stars: 84,
    lastCommitAt: '2026-05-01T09:00:00Z',
    createdAt: '2022-09-10T12:00:00Z',
  },
  {
    name: 'spring-boot-api-starter',
    description: 'Production-ready Spring Boot REST API template with JWT auth',
    url: 'https://github.com',
    language: 'Java',
    stars: 67,
    lastCommitAt: '2025-12-20T16:45:00Z',
    createdAt: '2023-02-01T11:00:00Z',
  },
  {
    name: 'pixel-ui-kit',
    description: 'Pixel art-inspired UI component library for React',
    url: 'https://github.com',
    language: 'TypeScript',
    stars: 53,
    lastCommitAt: '2026-02-10T08:30:00Z',
    createdAt: '2024-04-05T14:00:00Z',
  },
  {
    name: 'go-websocket-chat',
    description: 'Real-time chat application built with Go and WebSockets',
    url: 'https://github.com',
    language: 'Go',
    stars: 41,
    lastCommitAt: '2025-11-05T13:10:00Z',
    createdAt: '2023-08-15T10:00:00Z',
  },
  {
    name: 'devlog',
    description: 'Personal technical blog built with Next.js and MDX',
    url: 'https://github.com',
    language: 'JavaScript',
    stars: 29,
    lastCommitAt: '2026-04-10T20:00:00Z',
    createdAt: '2024-07-20T09:00:00Z',
  },
  {
    name: 'dotfiles',
    description: 'My personal dotfiles and shell configuration',
    url: 'https://github.com',
    language: 'CSS',
    stars: 18,
    lastCommitAt: '2026-05-10T11:00:00Z',
    createdAt: '2022-01-01T00:00:00Z',
  },
];

const PANEL_W = 1.1;
const PANEL_H = 1.5;
const PANEL_D = 0.04;
const CYAN = '#00ffff';

export default function RepoListObject({
  position,
  repos = MOCK_REPOS,
}: RepoListObjectProps) {
  const dev = useDevControls('RepoListObject', {
    posX: { value: 3.6, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: 2.3, min: -10, max: 10, step: 0.1 },
    rotY: { value: -2, min: -Math.PI, max: Math.PI, step: 0.01 },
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

  // 내부 데이터 라인 위치 (패널 안에 표현)
  const lineCount = 6;
  const linePositions = Array.from({ length: lineCount }, (_, i) => {
    const y = PANEL_H / 2 - 0.22 - i * ((PANEL_H - 0.4) / (lineCount - 1));
    return y;
  });

  return (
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

        {/* 내부 데이터 라인 (리스트 항목 암시) */}
        {linePositions.map((y, i) => (
          <mesh key={i} position={[0, y, PANEL_D / 2 + 0.001]}>
            <planeGeometry args={[PANEL_W * 0.82, 0.006]} />
            <meshBasicMaterial color={CYAN} transparent opacity={i === 0 ? 0.6 : 0.2} />
          </mesh>
        ))}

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
        {/* 로딩 텍스트 (closeup 도달 후 HTML 등장 전까지) */}
        <group visible={mode === 'closeup' && isCloseupReady && !isContentLoaded}>
          <Text
            font={R3F_FONTS.pixelKrSmall}
            position={[0, 0, PANEL_D / 2 + 0.01]}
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

      {mode === 'closeup' && <RepoListCloseupBox repos={repos} isContentLoaded={isContentLoaded} />}
    </group>
  );
}
