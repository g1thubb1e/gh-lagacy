import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useRepoListInteractionStore } from '../../stores/repoListInteractionStore';
import RepoListLabel from './RepoListLabel';
import RepoListCloseupBox from './RepoListCloseupBox';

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
  characterRef?: React.RefObject<THREE.Object3D | null>;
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
  characterRef: _characterRef,
}: RepoListObjectProps) {
  const dev = useDevControls('RepoListObject', {
    posX: { value: 6, min: -10, max: 10, step: 0.1 },
    posY: { value: 0.5, min: 0, max: 5, step: 0.1 },
    posZ: { value: -3, min: -10, max: 10, step: 0.1 },
  });
  const closeupDev = useDevControls('RepoListCloseupBox', {
    boxX: { value: -2, min: -5, max: 5, step: 0.1 },
    boxY: { value: 0.3, min: -3, max: 3, step: 0.1 },
    boxZ: { value: 0, min: -3, max: 3, step: 0.1 },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];

  const outerGroupRef = useRef<THREE.Group>(null);
  const bobGroupRef = useRef<THREE.Group>(null);
  const panelMeshRef = useRef<THREE.Mesh>(null);

  const mode = useRepoListInteractionStore((s) => s.mode);
  const setRepoListWorldPosition = useRepoListInteractionStore((s) => s.setRepoListWorldPosition);

  const isInZone = mode === 'inZone';
  const showLabel = mode === 'inZone';

  useEffect(() => {
    if (outerGroupRef.current) {
      const pos = new THREE.Vector3();
      outerGroupRef.current.getWorldPosition(pos);
      setRepoListWorldPosition(pos);
    }
  }, [finalPosition, setRepoListWorldPosition]);

  // zone 진입 시 패널 밝아짐
  useEffect(() => {
    if (!panelMeshRef.current) return;
    const mat = panelMeshRef.current.material as THREE.MeshBasicMaterial;
    mat.color.set(isInZone ? '#002828' : '#001520');
    mat.opacity = isInZone ? 0.85 : 0.65;
  }, [isInZone]);

  // sin 보빙
  useFrame(({ clock }) => {
    if (bobGroupRef.current) {
      bobGroupRef.current.position.y = Math.sin(clock.elapsedTime * 0.7) * 0.06;
    }
  });

  // 내부 데이터 라인 위치 (패널 안에 표현)
  const lineCount = 6;
  const linePositions = Array.from({ length: lineCount }, (_, i) => {
    const y = PANEL_H / 2 - 0.22 - i * ((PANEL_H - 0.4) / (lineCount - 1));
    return y;
  });

  return (
    <group ref={outerGroupRef} position={finalPosition}>
      <group ref={bobGroupRef} rotation={[0, Math.PI * 0.15, 0]}>
        {/* 패널 본체 */}
        <mesh ref={panelMeshRef}>
          <boxGeometry args={[PANEL_W, PANEL_H, PANEL_D]} />
          <meshBasicMaterial color="#001520" transparent opacity={0.65} depthWrite={false} />
        </mesh>

        {/* 시안 외곽선 */}
        <lineSegments>
          <edgesGeometry args={[new THREE.BoxGeometry(PANEL_W, PANEL_H, PANEL_D)]} />
          <lineBasicMaterial color={CYAN} toneMapped={false} />
        </lineSegments>

        {/* 내부 데이터 라인 (리스트 항목 암시) */}
        {linePositions.map((y, i) => (
          <mesh key={i} position={[0, y, PANEL_D / 2 + 0.001]}>
            <planeGeometry args={[PANEL_W * 0.82, 0.006]} />
            <meshBasicMaterial
              color={CYAN}
              transparent
              opacity={i === 0 ? 0.6 : 0.2}
            />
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
      </group>

      <group visible={showLabel}>
        <RepoListLabel
          position={[0, 0, 0]}
          labelName="내 레포 목록"
          active={showLabel}
          showPressE={isInZone}
        />
      </group>

      {mode === 'closeup' && (
        <RepoListCloseupBox
          position={[closeupDev.boxX, closeupDev.boxY, closeupDev.boxZ]}
          repos={repos}
        />
      )}
    </group>
  );
}
