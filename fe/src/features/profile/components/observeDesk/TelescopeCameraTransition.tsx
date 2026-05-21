// src/features/profile/components/observeDesk/TelescopeCameraTransition.tsx
import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';

const FOCUS_MS = 800;
const ZOOM_MS = 600;

/**
 * 망원경 전환 시 카메라를 오러리로 보간 이동.
 * Canvas 내부에 마운트되어야 함 (useThree 사용).
 *
 * focusing : 카메라가 오러리 근처로 이동 + lookAt
 * zooming  : 오러리 코어로 더 가깝게 줌인
 * circleExpand : 카메라는 정지, DOM 오버레이가 처리
 */
export default function TelescopeCameraTransition() {
    const { camera } = useThree();
    const phase = useTelescopeInteractionStore((s) => s.transitionPhase);
    const orreryPos = useTelescopeInteractionStore((s) => s.orreryWorldPos);
    const setPhase = useTelescopeInteractionStore((s) => s.setTransitionPhase);

    // 시작 카메라 상태 저장
    const startCamPos = useRef(new THREE.Vector3());
    const startLookAt = useRef(new THREE.Vector3());
    const startTimeRef = useRef<number | null>(null);
    const prevPhase = useRef(phase);

    useEffect(() => {
        // phase가 'focusing'으로 막 진입한 시점에 시작 위치 캡처
        if (phase === 'focusing' && prevPhase.current !== 'focusing') {
            startCamPos.current.copy(camera.position);
            // 카메라가 바라보던 점 근사 — 카메라 정면 방향 + 일정 거리
            const dir = new THREE.Vector3();
            camera.getWorldDirection(dir);
            startLookAt.current.copy(camera.position).add(dir.multiplyScalar(10));
            startTimeRef.current = performance.now();
        }

        // phase 전환 시점 타이머 리셋
        if (phase !== prevPhase.current) {
            if (phase === 'zooming') startTimeRef.current = performance.now();
        }

        prevPhase.current = phase;
    }, [phase, camera]);

    useFrame(() => {
        if (!orreryPos || !startTimeRef.current) return;

        const elapsed = performance.now() - startTimeRef.current;

        if (phase === 'focusing') {
            const t = Math.min(elapsed / FOCUS_MS, 1);
            const eased = easeInOutCubic(t);

            // 오러리 위쪽 비스듬히에서 바라보는 위치
            const targetPos = orreryPos.clone().add(new THREE.Vector3(1.2, 1.0, 1.5));
            camera.position.lerpVectors(startCamPos.current, targetPos, eased);
            camera.lookAt(
                new THREE.Vector3().lerpVectors(startLookAt.current, orreryPos, eased)
            );

            if (t >= 1) setPhase('zooming');
        } else if (phase === 'zooming') {
            const t = Math.min(elapsed / ZOOM_MS, 1);
            const eased = easeInCubic(t);

            // 코어로 더 가깝게 — 오러리 중심 바로 앞
            const startPos = orreryPos.clone().add(new THREE.Vector3(1.2, 1.0, 1.5));
            const endPos = orreryPos.clone().add(new THREE.Vector3(0.15, 0.1, 0.2));
            camera.position.lerpVectors(startPos, endPos, eased);
            camera.lookAt(orreryPos);

            if (t >= 1) setPhase('circleExpand');
        }
    });

    return null;
}

function easeInOutCubic(t: number) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function easeInCubic(t: number) {
    return t * t * t;
}