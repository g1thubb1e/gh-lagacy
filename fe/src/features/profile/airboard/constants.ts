// src/components/profile/airboard/constants.ts
import { BOARD_W, BOARD_D, NEON_CYAN, NEON_PINK } from '../../../constants';

/* ============================================================
   데크 (상단 둥근 정사각형)
   ============================================================ */
export const DECK_W = BOARD_W; // 12
export const DECK_D = BOARD_D; // 12
export const DECK_H = 0.6;
export const DECK_RADIUS = 0.3;
export const DECK_SMOOTHNESS = 4;

// 캐릭터 발 높이와 맞추기 위한 데크 상단 기준점
export const DECK_TOP_Y = 0.1;
export const DECK_CENTER_Y = DECK_TOP_Y - DECK_H / 2; // -0.2

/* ============================================================
   헐 (하단 사다리꼴 메탈 본체)
   ============================================================ */
export const HULL_TOP_W = DECK_W - 0.4;
export const HULL_TOP_D = DECK_D - 0.4;
export const HULL_BOTTOM_W = DECK_W - 3;
export const HULL_BOTTOM_D = DECK_D - 3;
export const HULL_HEIGHT = 1.2;
export const HULL_TOP_Y = DECK_CENTER_Y - DECK_H / 2; // 데크 바닥에 붙음
export const HULL_BOTTOM_Y = HULL_TOP_Y - HULL_HEIGHT;

/* ============================================================
   네온 엣지
   ============================================================ */
export const NEON_BAR_LENGTH = DECK_W - 3;
export const NEON_BAR_THICKNESS = 0.06;
export const NEON_BAR_OFFSET = DECK_W / 2 - 0.4;
export const NEON_BAR_Y = DECK_TOP_Y + 0.01;
export const NEON_EMISSIVE_INTENSITY = 1.8;

// 색상 (전역 constants 재export, 명시적으로 보여주기 위해)
export const NEON_COLOR_CYAN = NEON_CYAN;
export const NEON_COLOR_PINK = NEON_PINK;

/* ============================================================
   추진기
   ============================================================ */
// 메인 추진기 (모서리 4개)
export const MAIN_THRUSTER_INSET = 1.5; // 모서리에서 안쪽으로
export const MAIN_THRUSTER_Y = HULL_BOTTOM_Y;

// 보조 추진기 (측면)
export const AUX_THRUSTER_COUNT_PER_SIDE = 2; // 면당 2개
export const AUX_THRUSTER_Y = HULL_BOTTOM_Y + HULL_HEIGHT * 0.3; // 헐 측면 중간

/* ============================================================
   흙 패치 (잔디 그리드 영역)
   ============================================================ */
// 잔디 그리드 위치는 ProfilePage에서 [0, 0, -3]에 ContributionGrid가 놓임
// 실제 그리드 크기는 26 * 0.18 = 4.68 가로, 7 * 0.18 = 1.26 세로
export const GRASS_PATCH_W = 5.0;
export const GRASS_PATCH_D = 1.6;
export const GRASS_PATCH_DEPTH = 0.1; // 흙 패치 파임 깊이 (얕게)
export const GRASS_PATCH_POSITION: [number, number, number] = [0, DECK_TOP_Y, -3];

// 메탈 프레임 (흙 패치 둘러쌈)
export const FRAME_THICKNESS = 0.08;
export const FRAME_HEIGHT = 0.05;

/* ============================================================
   머티리얼 색상
   ============================================================ */
export const DECK_COLOR = '#3a4a6a'; // 메탈 블루-그레이 (이미지 3 톤)
export const HULL_COLOR = '#8a9bb5'; // 밝은 메탈
export const HULL_PANEL_COLOR = '#5a6f8e'; // 패널 라인용
export const SOIL_COLOR = '#3d2817'; // 흙 색
export const FRAME_COLOR = '#9aafd0'; // 메탈 프레임
