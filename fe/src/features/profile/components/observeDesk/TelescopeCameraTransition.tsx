// src/features/profile/components/observeDesk/TelescopeCameraTransition.tsx
import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';
import { useDevControls } from '../../../../hooks/useDevControls';

const FOCUS_MS = 800;
const ZOOM_MS = 1150;

export default function TelescopeCameraTransition() {
    const { camera } = useThree();
    const phase = useTelescopeInteractionStore((s) => s.transitionPhase);
    const orreryRef = useTelescopeInteractionStore((s) => s.orreryRef);
    const setPhase = useTelescopeInteractionStore((s) => s.setTransitionPhase);

    const cam = useDevControls('TelescopeCamera', {
        focusOffsetX: { value: 1.2, min: -3, max: 3, step: 0.05 },
        focusOffsetY: { value: 1.0, min: -2, max: 3, step: 0.05 },
        focusOffsetZ: { value: 1.5, min: -3, max: 3, step: 0.05 },
        zoomOffsetX: { value: 0.1, min: -1, max: 1, step: 0.01 },
        zoomOffsetY: { value: 0.6, min: -1, max: 1, step: 0.01 },
        zoomOffsetZ: { value: 0.4, min: -1, max: 1, step: 0.01 },
        lookAtOffsetY: { value: 0.63, min: -1, max: 1, step: 0.01 },

    });

    // transition 시작 시점에 캡처된 오러리 월드 좌표
    const orreryPosRef = useRef(new THREE.Vector3());
    const startCamPos = useRef(new THREE.Vector3());
    const startLookAt = useRef(new THREE.Vector3());
    const startTimeRef = useRef<number | null>(null);
    const prevPhase = useRef(phase);

    useEffect(() => {
        if (phase === 'focusing' && prevPhase.current !== 'focusing') {
            // ⭐ 이 시점에 월드 좌표 캡처 — 부모 행렬이 이미 업데이트된 상태
            if (orreryRef) {
                orreryRef.updateWorldMatrix(true, false);
                orreryRef.getWorldPosition(orreryPosRef.current);
                console.log('[TelescopeCamera] orrery world pos:', orreryPosRef.current);
            }

            startCamPos.current.copy(camera.position);
            const dir = new THREE.Vector3();
            camera.getWorldDirection(dir);
            startLookAt.current.copy(camera.position).add(dir.multiplyScalar(10));
            startTimeRef.current = performance.now();
        }

        if (phase !== prevPhase.current) {
            if (phase === 'zooming') startTimeRef.current = performance.now();
        }

        prevPhase.current = phase;
    }, [phase, camera, orreryRef]);

    useFrame(() => {
        if (!startTimeRef.current) return;
        const orreryPos = orreryPosRef.current;
        // lookAt 타겟 — 오러리 원점에서 y만큼 보정
        const lookAtTarget = orreryPos.clone();
        lookAtTarget.y += cam.lookAtOffsetY;

        const elapsed = performance.now() - startTimeRef.current;

        if (phase === 'focusing') {
            const t = Math.min(elapsed / FOCUS_MS, 1);
            const eased = easeInOutCubic(t);

            const targetPos = orreryPos
                .clone()
                .add(new THREE.Vector3(cam.focusOffsetX, cam.focusOffsetY, cam.focusOffsetZ));
            camera.position.lerpVectors(startCamPos.current, targetPos, eased);
            camera.lookAt(
                new THREE.Vector3().lerpVectors(startLookAt.current, lookAtTarget, eased)
            );

            if (t >= 1) setPhase('zooming');
        } else if (phase === 'zooming') {
            const t = Math.min(elapsed / ZOOM_MS, 1);
            const eased = easeInCubic(t);

            const startPos = orreryPos
                .clone()
                .add(new THREE.Vector3(cam.focusOffsetX, cam.focusOffsetY, cam.focusOffsetZ));
            const endPos = orreryPos
                .clone()
                .add(new THREE.Vector3(cam.zoomOffsetX, cam.zoomOffsetY, cam.zoomOffsetZ));
            camera.position.lerpVectors(startPos, endPos, eased);
            camera.lookAt(lookAtTarget);

            if (t >= 1) setPhase('circleExpand');
        }
        return null;
    });
}

function easeInOutCubic(t: number) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function easeInCubic(t: number) {
    return t * t * t;
}