// src/components/profile/StarObject.tsx
import { useState, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF, Html, Shadow, Center } from '@react-three/drei';

interface Repo {
  name: string;
  stars: number;
  url: string;
  language: string;
}

interface StarObjectProps {
  position?: [number, number, number];
  repo?: Repo;
}

const MOCK_TOP_REPO: Repo = {
  name: 'awesome-project',
  stars: 312,
  url: 'https://github.com/',
  language: 'TypeScript',
};

useGLTF.preload('/star.glb');

export default function StarObject({ position = [-3.0, 1.2, 3], repo = MOCK_TOP_REPO }: StarObjectProps) {
  const { scene } = useGLTF('/star.glb');
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);

  const cloned = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;

      // 안경 관련 mesh는 색 변경 제외
      if (mesh.name === 'Plane006' || mesh.name === 'Plane006_1') {
        mesh.material = (mesh.material as THREE.Material).clone(); // 원본 머티리얼 복사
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
    <group position={position}>
      {/* 별 아래 바닥 원형 그림자 */}
      <Shadow position={[0, -0.89, 0]} scale={0.6} opacity={0.25} color="#fff099" />
      <Center>
        <primitive object={cloned} scale={1.8} />
      </Center>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation();
          ``;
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
