// src/features/profile/StarObject.tsx
import { useState, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Html, Shadow, Center, useAnimations } from '@react-three/drei';
import { useDevControls } from '../../../../hooks/useDevControls';

interface Repo {
  name: string;
  stars: number;
  url: string;
  language: string;
}

interface StarObjectProps {
  position?: [number, number, number]; // 기본값 안 줌
  repo?: Repo;
  characterRef?: React.RefObject<THREE.Object3D | null>;
}

const MOCK_TOP_REPO: Repo = {
  name: 'awesome-project',
  stars: 312,
  url: 'https://github.com/',
  language: 'TypeScript',
};

useGLTF.preload('/star.glb');

export default function StarObject({
  position, // ← 기본값 제거
  repo = MOCK_TOP_REPO,
  characterRef,
}: StarObjectProps) {
  // leva 컨트롤 — 위치 튜닝용
  const dev = useDevControls('StarObject', {
    posX: { value: -2, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.0, min: 0, max: 5, step: 0.1 },
    posZ: { value: 2.5, min: -10, max: 10, step: 0.1 },
  });

  // 외부에서 position prop을 명시했으면 그걸, 아니면 leva 값을 사용
  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];
  const groupRef = useRef<THREE.Group>(null); // 애니메이션을 적용할 group ref
  const { scene, animations } = useGLTF('/star.glb');
  const { actions } = useAnimations(animations, groupRef); // actions 가져오기

  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);

  const cloned = useMemo(() => scene.clone(true), [scene]);

  // starAction 애니메이션 실행
  useEffect(() => {
    if (actions.starAction) {
      actions.starAction.reset().play(); // starAction 실행
    }
  }, [actions]);

  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;

      if (mesh.name === 'Plane006' || mesh.name === 'Plane006_1') {
        mesh.material = (mesh.material as THREE.Material).clone();
        return;
      }
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color?.set(hovered ? '#ffe566' : '#ffd700');
      mat.emissive?.set(hovered ? '#ffaa00' : '#ff8800');
      mat.emissiveIntensity = hovered ? 1.2 : 0.5;
      mat.needsUpdate = true;
    });
  }, [cloned, hovered]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <group position={finalPosition}>
      <Shadow position={[0, -0.89, 0]} scale={0.6} opacity={0.25} color="#fff099" />
      <Center>
        {/* 1. 이 그룹에서 X축을 마이너스 방향으로 회전시켜 위를 보게 합니다. */}
        <group rotation={[-0.1, 0, 0]}>
          {/* 2. 실제 애니메이션은 이 내부 그룹에서 실행됩니다. */}
          <group ref={groupRef}>
            <primitive object={cloned} scale={1.8} />
          </group>
        </group>
      </Center>

      {/* 인터랙션 영역 */}
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          setClicked((v) => !v);
        }}
      >
        <boxGeometry args={[2.2, 2.2, 2.2]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {hovered && !clicked && (
        <group position={[0, 1.6, 0]}>
          <Html center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(5, 8, 20, 0.82)',
                border: '1px solid #ffd70066',
                borderRadius: '8px',
                padding: '6px 12px',
                color: '#ffd700',
                fontFamily: "'Space Mono', monospace",
                fontSize: '11px',
                whiteSpace: 'nowrap',
                backdropFilter: 'blur(8px)',
              }}
            >
              ⭐ {repo.stars.toLocaleString()} &nbsp;·&nbsp; {repo.name}
            </div>
          </Html>
        </group>
      )}

      {clicked && (
        <group position={[0, 2.0, 0]}>
          <Html center style={{ pointerEvents: 'auto' }}>
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
              style={{
                background: 'rgba(5, 8, 20, 0.92)',
                border: '1px solid #ffd700aa',
                borderRadius: '12px',
                padding: '14px 18px',
                color: '#e0e8ff',
                fontFamily: "'Space Mono', monospace",
                fontSize: '12px',
                backdropFilter: 'blur(12px)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                width: '220px',
                boxSizing: 'border-box',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    color: '#ffd700',
                    fontWeight: 700,
                    fontSize: '13px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {repo.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setClicked(false);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#888',
                    cursor: 'pointer',
                    fontSize: '18px',
                    lineHeight: 1,
                    padding: 0,
                    flexShrink: 0,
                  }}
                >
                  ×
                </button>
              </div>

              <div style={{ color: '#a0b4e0', fontSize: '11px' }}>
                ⭐ {repo.stars.toLocaleString()} stars &nbsp;·&nbsp; {repo.language}
              </div>

              <a
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: 'block',
                  background: '#ffd700',
                  color: '#000',
                  textAlign: 'center',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  fontWeight: 700,
                  fontSize: '11px',
                  textDecoration: 'none',
                  marginTop: '2px',
                  cursor: 'pointer',
                }}
              >
                GitHub에서 보기 →
              </a>
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}
