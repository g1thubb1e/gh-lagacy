import { Fragment, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useGLTF, Center } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { SkeletonUtils } from 'three-stdlib';
import { useDevControls } from '../../../../hooks/useDevControls';
import { useKioskInteractionStore } from '../../stores/kioskInteractionStore';
import { useOutlineStore } from '../../stores/outlineStore';
import KioskCloseupPanel from './KioskCloseupPanel';
import KioskLabel from './KioskLabel';
import { useGridWalkInteractionStore } from '../../stores/gridWalkInteractionStore';
import CollisionBox from '../CollisionBox';

interface KioskObjectProps {
  position?: [number, number, number];
  characterRef: React.RefObject<THREE.Group | null>;
}

useGLTF.preload('/models/profile/gridPanel.glb');

export default function KioskObject({ position }: KioskObjectProps) {
  const dev = useDevControls('KioskObject', {
    posX: { value: 3.7, min: -10, max: 10, step: 0.1 },
    posY: { value: 1.4, min: -2, max: 5, step: 0.1 },
    posZ: { value: -2.5, min: -10, max: 10, step: 0.1 },
    rotY: { value: 1.55, min: -Math.PI, max: Math.PI, step: 0.05 },
    scale: { value: 1.0, min: 0.1, max: 3, step: 0.05 },
  });

  const collisionDev = useDevControls('KioskObject Collision', {
    sizeX: { value: 0.9, min: 0.1, max: 5, step: 0.05 },
    sizeY: { value: 1.8, min: 0.1, max: 5, step: 0.05 },
    sizeZ: { value: 0.9, min: 0.1, max: 5, step: 0.05 },
    offsetX: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetY: { value: 0, min: -2, max: 2, step: 0.05 },
    offsetZ: { value: 0, min: -2, max: 2, step: 0.05 },
    debug: { value: true },
  });

  const finalPosition: [number, number, number] = position ?? [dev.posX, dev.posY, dev.posZ];
  const finalRotation: [number, number, number] = [0, dev.rotY, 0];

  const { scene } = useGLTF('/models/profile/gridPanel.glb');
  const cloned = useMemo(() => SkeletonUtils.clone(scene), [scene]);
  const outerGroupRef = useRef<THREE.Group>(null);

  // pay_interface_screen 메시 ref — world matrix 복사에 사용
  const screenMeshRef = useRef<THREE.Mesh | null>(null);
  // alignGroup: outerGroup 형제. screenMesh의 world pos/quat을 매 프레임 복사
  const alignGroupRef = useRef<THREE.Group>(null);

  const mode = useKioskInteractionStore((s) => s.mode);
  const isCloseupReady = useKioskInteractionStore((s) => s.isCloseupReady);
  const setKioskWorldPosition = useKioskInteractionStore((s) => s.setKioskWorldPosition);
  const isInZone = mode === 'inZone';

  useEffect(() => {
    if (outerGroupRef.current) {
      const pos = new THREE.Vector3();
      outerGroupRef.current.getWorldPosition(pos);
      setKioskWorldPosition(pos);
    }
  }, [finalPosition, setKioskWorldPosition]);

  // 머티리얼 설정 + screenMeshRef 잡기 (1회)
  useEffect(() => {
    cloned.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;
      mesh.material = (mesh.material as THREE.Material).clone();

      const mat = mesh.material as THREE.MeshStandardMaterial;

      if (mat.name === 'kiosk_unit_frame') {
        mat.color.set('#eeeeee');
        mat.roughness = 0.15;
        mat.metalness = 0.64;
      } else if (mat.name === 'pay_interface_screen') {
        mat.color.set('#000000');
        mat.emissive = new THREE.Color('#000000');
        mat.emissiveIntensity = 0;
        mat.metalness = 0;
        mat.roughness = 0.8;
        // screen 메시 참조 저장
        screenMeshRef.current = mesh;
      }
      mat.needsUpdate = true;
    });
  }, [cloned]);

  // Outline
  const setSelectedMeshes = useOutlineStore((s) => s.setSelectedMeshes);
  const clearSelection = useOutlineStore((s) => s.clearSelection);
  const myMeshesRef = useRef<THREE.Mesh[]>([]);

  useEffect(() => {
    const meshes: THREE.Mesh[] = [];
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) meshes.push(mesh);
    });
    myMeshesRef.current = meshes;
  }, [cloned]);

  useEffect(() => {
    if (isInZone) {
      setSelectedMeshes(myMeshesRef.current);
    } else {
      const current = useOutlineStore.getState().selectedMeshes;
      if (current === myMeshesRef.current) {
        clearSelection();
      }
    }
  }, [isInZone, setSelectedMeshes, clearSelection]);

  // 매 프레임: screenMesh의 world position & quaternion을 alignGroup에 복사
  const _tmpPos = useMemo(() => new THREE.Vector3(), []);
  const _tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const walkMode = useGridWalkInteractionStore((s) => s.mode);
  const isWalking = walkMode === 'walking' || walkMode === 'transitioning';

  useFrame(() => {
    if (!screenMeshRef.current || !alignGroupRef.current) return;
    screenMeshRef.current.getWorldPosition(_tmpPos);
    screenMeshRef.current.getWorldQuaternion(_tmpQuat);
    alignGroupRef.current.position.copy(_tmpPos);
    alignGroupRef.current.quaternion.copy(_tmpQuat);
  });
  useFrame(({ camera }) => {
    if (!screenMeshRef.current || !alignGroupRef.current) return;
    screenMeshRef.current.getWorldPosition(_tmpPos);
    alignGroupRef.current.position.copy(_tmpPos);

    // quaternion 복사 대신 카메라를 향하도록
    alignGroupRef.current.quaternion.copy(camera.quaternion);
  });
  return (
    <Fragment>
      {/* 키오스크 3D 모델 */}
      <group ref={outerGroupRef} position={finalPosition} rotation={finalRotation} visible={!isWalking}>
        <Center bottom>
          <primitive object={cloned} scale={dev.scale} />
        </Center>

        <group visible={isInZone}>
          <KioskLabel active={isInZone} showPressE={isInZone} />
        </group>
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

      {/* alignGroup: screenMesh의 world transform을 따라가는 형제 group
          KioskCloseupPanel의 Html은 이 좌표계 기준으로 렌더됨 → 화면과 평행 */}
      <group ref={alignGroupRef}>
        {mode === 'closeup' && isCloseupReady && walkMode === 'idle' && <KioskCloseupPanel />}
      </group>
    </Fragment>
  );
}
