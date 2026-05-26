// src/features/profile/stores/collisionStore.ts
// 캐릭터 이동을 막을 충돌 박스를 등록/해제하는 스토어.
// AABB(Axis-Aligned Bounding Box) 기반 — 회전 불필요한 정적 장애물에 적합.
//
// 사용:
//   const id = useId();
//   useEffect(() => {
//     registerCollider(id, position, size);
//     return () => unregisterCollider(id);
//   }, [...]);
//
// 또는 CollisionBox 컴포넌트로 선언적 사용.

import * as THREE from 'three';

interface ColliderEntry {
    min: THREE.Vector3;
    max: THREE.Vector3;
}

// store 외부에서 직접 접근 (useFrame 안에서 호출되므로 React 리렌더 우회)
const colliders = new Map<string, ColliderEntry>();

export function registerCollider(
    id: string,
    position: [number, number, number],
    size: [number, number, number],
): void {
    const [px, py, pz] = position;
    const [sx, sy, sz] = size;
    const hx = sx / 2;
    const hy = sy / 2;
    const hz = sz / 2;
    colliders.set(id, {
        min: new THREE.Vector3(px - hx, py - hy, pz - hz),
        max: new THREE.Vector3(px + hx, py + hy, pz + hz),
    });
}

export function unregisterCollider(id: string): void {
    colliders.delete(id);
}

/**
 * (x, z) 점 + 반지름이 어느 박스와 겹치는지 검사.
 * y축은 무시 (캐릭터는 바닥 위에 있다는 가정).
 * 겹치면 해당 ColliderEntry 반환, 아니면 null.
 */
export function checkCollision(x: number, z: number, radius: number): ColliderEntry | null {
    for (const entry of colliders.values()) {
        if (
            x + radius > entry.min.x &&
            x - radius < entry.max.x &&
            z + radius > entry.min.z &&
            z - radius < entry.max.z
        ) {
            return entry;
        }
    }
    return null;
}