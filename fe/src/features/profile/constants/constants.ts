// src/components/profile/airboard/constants.ts
import { BOARD_W, BOARD_D, NEON_CYAN, NEON_PINK } from '../../../constants/constants';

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
export const GRASS_PATCH_HEIGHT = 0.18; // 데크 위로 솟은 높이
export const GRASS_PATCH_BASE_Y = DECK_TOP_Y; // 데크 표면 = 화단 바닥 시작점
export const GRASS_PATCH_POSITION: [number, number, number] = [0, DECK_TOP_Y, -3];

// 메탈 프레임 (화단 측면을 둘러싸는 벽)
export const FRAME_THICKNESS = 0.08;
export const FRAME_HEIGHT = GRASS_PATCH_HEIGHT; // 프레임 높이 = 화단 높이

/* ============================================================
   머티리얼 색상
   ============================================================ */
// === 은색(Silver) 테마 색상 ===
// 데크: 적당히 어둡고 세련된 중간톤 은색
export const DECK_COLOR = '#e2e8f0';
export const DECK_SIDE_COLOR = '#c0c8de';

// 선체(하단): 데크보다 한 톤 더 어두운 묵직한 메탈
export const HULL_COLOR = '#64748b';

// 엔진 하우징: 가장 어두운 쇳덩이 질감
export const ENGINE_HOUSING_COLOR = '#475569';

// 잔디 화단 프레임: 데크보다 살짝 밝은 은색으로 엣지 포인트
export const FRAME_COLOR = '#cbd5e1';

// 흙 색상: 전체적인 톤에 맞추어 차분하고 깊이 있는 브라운
export const SOIL_COLOR = '#785a46';

export const HULL_PANEL_COLOR = '#5a6f8e'; // 패널 라인용

/* ============================================================
   추진기 도넛 엔진 (Step 5 재작성에 맞춰 갱신)
   ============================================================ */

// === 엔진 하우징 (짧은 원통, 헐 바닥에 살짝 노출) ===
export const ENGINE_HOUSING_RADIUS = 0.55;
export const ENGINE_HOUSING_HEIGHT = 0.15;
export const ENGINE_HOUSING_SEGMENTS = 24;

// === 메인 추진기 도넛 (2단) ===
export const MAIN_DONUT_RADIUS = 0.45; // 토러스 큰 반지름
export const MAIN_DONUT_TUBE = 0.05; // 튜브 두께
export const MAIN_DONUT_RADIAL_SEG = 12;
export const MAIN_DONUT_TUBULAR_SEG = 32;

// 상단 도넛: 원통 상단 림 (y = +HEIGHT/2 - tube)
export const MAIN_DONUT_TOP_Y_OFFSET = ENGINE_HOUSING_HEIGHT / 2 - MAIN_DONUT_TUBE * 0.3;
// 하단 도넛: 원통 하단 림 (y = -HEIGHT/2 + tube)
export const MAIN_DONUT_BOTTOM_Y_OFFSET = -ENGINE_HOUSING_HEIGHT / 2 + MAIN_DONUT_TUBE * 0.3;

// === 보조 추진기 도넛 엔진 (작은 사이즈) ===
export const AUX_HOUSING_RADIUS = 0.22;
export const AUX_HOUSING_HEIGHT = 0.08;
export const AUX_HOUSING_SEGMENTS = 16;

// === 헐 측면 표면 좌표 보간 (AUX 매립 위치) ===
export const AUX_INTERP_RATIO = 0.3;
export const AUX_HULL_HALF_W = HULL_BOTTOM_W / 2 + (HULL_TOP_W / 2 - HULL_BOTTOM_W / 2) * AUX_INTERP_RATIO;
export const AUX_HULL_HALF_D = HULL_BOTTOM_D / 2 + (HULL_TOP_D / 2 - HULL_BOTTOM_D / 2) * AUX_INTERP_RATIO;
export const AUX_INSET_DEPTH = AUX_HOUSING_HEIGHT * 0.4;

export const AUX_DONUT_RADIUS = 0.18;
export const AUX_DONUT_TUBE = 0.025;
export const AUX_DONUT_RADIAL_SEG = 10;
export const AUX_DONUT_TUBULAR_SEG = 20;

export const AUX_DONUT_TOP_Y_OFFSET = AUX_HOUSING_HEIGHT / 2 - AUX_DONUT_TUBE * 0.3;
export const AUX_DONUT_BOTTOM_Y_OFFSET = -AUX_HOUSING_HEIGHT / 2 + AUX_DONUT_TUBE * 0.3;

// === 발광 ===
export const DONUT_COLOR_MAIN = '#00d4ff';
export const DONUT_COLOR_AUX = '#00d4ff';
export const DONUT_EMISSIVE_INTENSITY_MIN = 1.5;
export const DONUT_EMISSIVE_INTENSITY_MAX = 2.5;
export const DONUT_BREATH_SPEED = 2.5;
// 두 도넛(상/하) 위상 차이 — 윙윙 진동 핵심
export const DONUT_PHASE_OFFSET = Math.PI; // 정반대 위상 (한쪽 밝아질 때 한쪽 어두워짐)

/* ============================================================
   호버 글로우 (Step 5.5 에서 사용)
   ============================================================ */
export const HOVER_GLOW_W = DECK_W * 0.95; // 데크보다 살짝 작게
export const HOVER_GLOW_D = DECK_D * 0.95;
export const HOVER_GLOW_OFFSET_Y = -0.3; // 헐 바닥 아래 약간 떨어진 위치
export const HOVER_GLOW_COLOR = '#00d4ff';
export const HOVER_GLOW_OPACITY = 0.35; // 약하게
export const HOVER_GLOW_EMISSIVE_INTENSITY = 0.8;

/* ============================================================
   데크 패턴 오버레이
   ============================================================ */
export const DECK_PATTERN_OFFSET_Y = 0.01;
export const DECK_PATTERN_INSET = DECK_RADIUS;
export const DECK_PATTERN_W = DECK_W - DECK_PATTERN_INSET * 2;
export const DECK_PATTERN_D = DECK_D - DECK_PATTERN_INSET * 2;
export const DECK_PATTERN_TEXTURE_URL = '/airboard_texture.png';

/* ============================================================
   분사 입자 링 (Step 5.7 신규, 기본 비활성)
   ============================================================ */
export const EMITTER_RING_RADIUS = 0.4;
export const EMITTER_RING_TUBE = 0.025;
export const EMITTER_RING_COUNT = 1; // 추진기당 동시에 떠있는 링 개수
export const EMITTER_RING_LIFETIME = 1.4; // 초, 한 링이 위로 떠올라 사라지는 시간
export const EMITTER_RING_FALL_DISTANCE = 1.2; // 아래로 떨어지는 총 거리
export const EMITTER_RING_COLOR = '#00d4ff';
export const EMITTER_RING_EMISSIVE_INTENSITY = 2.0;
export const EMITTER_RING_RADIAL_SEG = 8; // 가벼운 세그먼트 (입자성)
export const EMITTER_RING_TUBULAR_SEG = 20;

/* ============================================================
   UFO 빔 (Thrusters 내장, 정적 메시)
   ============================================================ */
export const BEAM_HEIGHT = 1.2;
export const BEAM_TOP_RADIUS = ENGINE_HOUSING_RADIUS * 0.85;
export const BEAM_BOTTOM_RADIUS = ENGINE_HOUSING_RADIUS * 0.85; // ← 상단과 동일하게 → 곧은 원통
export const BEAM_SEGMENTS = 20;
export const BEAM_COLOR = '#00d4ff';
export const BEAM_OPACITY_MIN = 0.06;
export const BEAM_OPACITY_MAX = 0.22;
export const BEAM_BREATH_SPEED = 1.6;

// 엔진 출력 링 (빔 내부에서 아래로 이동)
export const EXHAUST_RING_COUNT = 2; // 링 개수 (많을수록 촘촘, 2~3 추천)
export const EXHAUST_RING_RADIUS = ENGINE_HOUSING_RADIUS * 0.75; // 빔보다 살짝 작게
export const EXHAUST_RING_TUBE = 0.03;
export const EXHAUST_RING_SPEED = 0.9; // 아래로 이동 속도 (클수록 빠름)
export const EXHAUST_RING_COLOR = '#00d4ff';
export const EXHAUST_RING_OPACITY = 0.55;
export const EXHAUST_RING_RADIAL_SEG = 10;
export const EXHAUST_RING_TUBULAR_SEG = 24;
