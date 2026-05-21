// src/utils/achievements.ts
// 도전과제 시스템 — 세션 단위 저장 (백엔드 연동 전 임시)
// sessionStorage에 unlock 시각(ISO)을 저장. 새 탭/세션마다 초기화됨.

export type AchievementId = 'bear' | 'slot2' | 'slot3' | 'slot4' | 'slot5';

export interface AchievementDef {
    id: AchievementId;
    title: string;       // 잠금 해제 후 노출
    desc: string;        // 잠금 해제 후 노출
    hiddenTitle: string; // 잠금 상태 노출
    hiddenDesc: string;  // 잠금 상태 노출
}

// 한 곳에서 정의 — 이스터에그 추가 시 여기만 손대면 됨
export const ACHIEVEMENTS: AchievementDef[] = [
    {
        id: 'bear',
        title: '곰을 발견했다!',
        desc: '기여 잔디에서 숨어있는 곰을 마주쳤습니다.',
        hiddenTitle: '???',
        hiddenDesc: '잔디밭 어딘가에 무언가 숨어있다.',
    },
    {
        id: 'slot2',
        title: '???',
        desc: '???',
        hiddenTitle: '???',
        hiddenDesc: '아직 발견되지 않은 비밀.',
    },
    {
        id: 'slot3',
        title: '???',
        desc: '???',
        hiddenTitle: '???',
        hiddenDesc: '아직 발견되지 않은 비밀.',
    },
    {
        id: 'slot4',
        title: '???',
        desc: '???',
        hiddenTitle: '???',
        hiddenDesc: '아직 발견되지 않은 비밀.',
    },
    {
        id: 'slot5',
        title: '???',
        desc: '???',
        hiddenTitle: '???',
        hiddenDesc: '아직 발견되지 않은 비밀.',
    },
];

const STORAGE_KEY = 'githubble:achievements';

type UnlockedMap = Partial<Record<AchievementId, string>>; // id -> ISO date

function read(): UnlockedMap {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    } catch {
        return {};
    }
}

function write(map: UnlockedMap): void {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
    } catch {
        // sessionStorage 사용 불가 환경 — 조용히 무시
    }
}

export function isUnlocked(id: AchievementId): boolean {
    return Boolean(read()[id]);
}

export function getUnlockedAt(id: AchievementId): string | undefined {
    return read()[id];
}

/**
 * 도전과제 잠금 해제. 이미 해제된 경우 false 반환 (토스트 중복 방지용).
 */
export function unlock(id: AchievementId): boolean {
    const map = read();
    if (map[id]) return false;
    map[id] = new Date().toISOString();
    write(map);
    return true;
}