// src/features/profile/components/observeDesk/TelescopeCameraTransition.tsx
import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTelescopeInteractionStore } from '../../stores/telescopeInteractionStore';

const FOCUS_MS = 800;
const ZOOM_MS = 1150;

const CAM_FOCUS_OFFSET_X = 1.2;
const CAM_FOCUS_OFFSET_Y = 1.0;
const CAM_FOCUS_OFFSET_Z = 1.5;
const CAM_ZOOM_OFFSET_X = 0.1;
const CAM_ZOOM_OFFSET_Y = 0.6;
const CAM_ZOOM_OFFSET_Z = 0.4;
const CAM_LOOK_AT_OFFSET_Y = 0.63;

export default function TelescopeCameraTransition() {
    const { camera } = useThree();
    const phase = useTelescopeInteractionStore((s) => s.transitionPhase);
    const orreryRef = useTelescopeInteractionStore((s) => s.orreryRef);
    const setPhase = useTelescopeInteractionStore((s) => s.setTransitionPhase);

    // transition 시작 시점에 캡처된 오러리 월드 좌표
    const orreryPosRef = useRef(new THREE.Vector3());
    const startCamPos = useRef(new THREE.Vector3());
    const startLookAt = useRef(new THREE.Vector3());
    const startTimeRef = useRef<number | null>(null);
    const prevPhase = useRef(phase);

    useEffect(() => {
        if (phase === 'focusing' && prevPhase.current !== 'focusing') {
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
        const lookAtTarget = orreryPos.clone();
        lookAtTarget.y += CAM_LOOK_AT_OFFSET_Y;

        const elapsed = performance.now() - startTimeRef.current;

        if (phase === 'focusing') {
            const t = Math.min(elapsed / FOCUS_MS, 1);
            const eased = easeInOutCubic(t);

            const targetPos = orreryPos
                .clone()
                .add(new THREE.Vector3(CAM_FOCUS_OFFSET_X, CAM_FOCUS_OFFSET_Y, CAM_FOCUS_OFFSET_Z));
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
                .add(new THREE.Vector3(CAM_FOCUS_OFFSET_X, CAM_FOCUS_OFFSET_Y, CAM_FOCUS_OFFSET_Z));
            const endPos = orreryPos
                .clone()
                .add(new THREE.Vector3(CAM_ZOOM_OFFSET_X, CAM_ZOOM_OFFSET_Y, CAM_ZOOM_OFFSET_Z));
            camera.position.lerpVectors(startPos, endPos, eased);
            camera.lookAt(lookAtTarget);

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
