/* 보드 치수 */
export const BOARD_W: number = 12;
export const BOARD_D: number = 12;
export const BOARD_H: number = 0.2;
export const BOARD_LINE: number = 0.03;

/* ============================================================
   Profile 전역 Scene / Layout 기준점
   ============================================================ */
// 캐릭터 발 높이와 맞추기 위한 데크 상단 기준점
export const DECK_TOP_Y = 0.1;
export const DECK_CENTER_Y = DECK_TOP_Y - 0.6 / 2; // DECK_H(0.6) / 2

// 화단 (잔디 그리드 영역)
export const GRASS_PATCH_HEIGHT = 0.18;            // 데크 위로 솟은 높이
export const GRASS_PATCH_BASE_Y = DECK_TOP_Y;       // 데크 표면 = 화단 바닥 시작점
export const GRASS_PATCH_POSITION: [number, number, number] = [0, DECK_TOP_Y, -3];
