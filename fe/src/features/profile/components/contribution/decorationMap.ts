import { CELL_SIZE } from '../../../../constants/constants';

const BASE = '/models/profile/streak/';

// ============================================================
// 모든 확률 설정 — 이 객체 한 곳에서 튜닝
// ============================================================
export const DECORATION_PROBABILITIES = {
  level0: {
    emptyRate: 0.8, // 회색 셀의 빈 칸 비율
  },
  level2: {
    subRate: 0.5, // 서브 메쉬 추가 확률
  },
  level3: {
    forestClusterRate: 0.3, // 숲 클러스터 패턴 확률
    forestClusterCount: 3, // 클러스터당 작은 나무 개수
    subRate: 1.0, // 일반 패턴일 때 서브 메쉬 비율 (항상 1개)
  },
  level4: {
    subRate: 0.5, // 서브 메쉬 추가 확률 (tile-tree-quad 제외)
    twoSubRate: 0.5, // 서브가 있을 때 2개 확률
  },
  globalBearRate: 0.003, // 평균 0.5마리, 가끔 등장하는 이스터에그
} as const;

// ============================================================
// 메쉬별 기본 스케일 + Y 오프셋
// ============================================================
export interface MeshMeta {
  scale: number;
  yOffset: number;
}

export const MESH_META: Record<string, MeshMeta> = {
  // 식물
  'grass.glb': { scale: 0.1, yOffset: 0 },
  'plant.glb': { scale: 0.1, yOffset: 0 },
  'plantA_forest.glb': { scale: 0.15, yOffset: 0 },
  'plantB_forest.glb': { scale: 0.15, yOffset: 0 },
  'flowers.glb': { scale: 0.1, yOffset: 0 },
  'flowers-tall.glb': { scale: 0.1, yOffset: 0 },
  // 돌
  'rocks.glb': { scale: 0.1, yOffset: 0 },
  'stones.glb': { scale: 0.1, yOffset: 0 },
  'rocksA_forest.glb': { scale: 0.15, yOffset: 0 },
  'rocksB_forest.glb': { scale: 0.15, yOffset: 0 },
  // 흙/크리스탈
  'detail-dirt-large.glb': { scale: 0.1, yOffset: 0 },
  'detail-crystal-large.glb': { scale: 0.08, yOffset: 0 },
  // 덤불 (rocks-large인데 실제론 덤불)
  'detail-rocks-large.glb': { scale: 0.07, yOffset: 0 }, // 작게
  // 나무
  'tree.glb': { scale: 0.1, yOffset: 0 },
  'tree-pine.glb': { scale: 0.1, yOffset: 0 },
  'tree-pine-small.glb': { scale: 0.06, yOffset: 0 },
  'detail-tree.glb': { scale: 0.1, yOffset: 0 },
  'tree_forest.glb': { scale: 0.1, yOffset: 0 },
  'detail_forest.glb': { scale: 0.1, yOffset: 0 },
  // 특수
  'tile-tree-quad.glb': { scale: 0.1, yOffset: 0 },
  'character_bear.gltf': { scale: 0.08, yOffset: 0 },
};

// ============================================================
// Leva 메쉬별 스케일 타입 + 파일→키 매핑
// ============================================================
export type MeshScales = {
  grass: number;
  plant: number;
  plantA: number;
  plantB: number;
  flowers: number;
  flowersTall: number;
  rocks: number;
  stones: number;
  rocksA: number;
  rocksB: number;
  detailDirtLarge: number;
  detailCrystalLarge: number;
  detailRocksLarge: number;
  tree: number;
  treePine: number;
  treePineSmall: number;
  detailTree: number;
  treeForest: number;
  detailForest: number;
  tileTreeQuad: number;
  bear: number;
};

const FILE_TO_SCALE_KEY: Record<string, keyof MeshScales> = {
  'grass.glb': 'grass',
  'plant.glb': 'plant',
  'plantA_forest.glb': 'plantA',
  'plantB_forest.glb': 'plantB',
  'flowers.glb': 'flowers',
  'flowers-tall.glb': 'flowersTall',
  'rocks.glb': 'rocks',
  'stones.glb': 'stones',
  'rocksA_forest.glb': 'rocksA',
  'rocksB_forest.glb': 'rocksB',
  'detail-dirt-large.glb': 'detailDirtLarge',
  'detail-crystal-large.glb': 'detailCrystalLarge',
  'detail-rocks-large.glb': 'detailRocksLarge',
  'tree.glb': 'tree',
  'tree-pine.glb': 'treePine',
  'tree-pine-small.glb': 'treePineSmall',
  'detail-tree.glb': 'detailTree',
  'tree_forest.glb': 'treeForest',
  'detail_forest.glb': 'detailForest',
  'tile-tree-quad.glb': 'tileTreeQuad',
  'character_bear.gltf': 'bear',
};

// Leva 값 우선, 없으면 MESH_META 기본값 (originalFile = 겨울 swap 전 파일명)
function resolveScale(originalFile: string, meshScales?: MeshScales): number {
  if (meshScales) {
    const key = FILE_TO_SCALE_KEY[originalFile];
    if (key !== undefined) return meshScales[key];
  }
  return MESH_META[originalFile]?.scale ?? 0.1;
}

// ============================================================
// Winter swap
// ============================================================
const WINTER_SWAPS: Record<string, string> = {
  'tree.glb': 'tree-snow.glb',
  'tree-pine.glb': 'tree-pine-snow.glb',
  'tree-pine-small.glb': 'tree-pine-snow-small.glb',
  'detail-tree.glb': 'snow-detail-tree.glb',
  'detail-tree-large.glb': 'snow-detail-tree-large.glb',
  'detail-rocks.glb': 'snow-detail-rocks.glb',
  'detail-rocks-large.glb': 'snow-detail-rocks-large.glb',
  'detail-crystal.glb': 'snow-detail-crystal.glb',
  'detail-crystal-large.glb': 'snow-detail-crystal-large.glb',
  'detail-dirt.glb': 'snow-detail-dirt.glb',
  'detail-dirt-large.glb': 'snow-detail-dirt-large.glb',
};

function applyWinter(file: string, isWinter: boolean): string {
  return isWinter && WINTER_SWAPS[file] ? WINTER_SWAPS[file] : file;
}

// ============================================================
// LEVEL_MAPS — file + weight만 (scale/yOffset는 MESH_META에서)
// ============================================================
interface WeightedEntry {
  file: string;
  weight: number;
}

const LEVEL_MAPS: Record<number, WeightedEntry[]> = {
  0: [
    { file: 'rocks.glb', weight: 0.55 },
    { file: 'stones.glb', weight: 0.28 },
    { file: 'detail-dirt-large.glb', weight: 0.17 },
  ],
  1: [
    { file: 'grass.glb', weight: 0.27 },
    { file: 'plantB_forest.glb', weight: 0.2 },
    { file: 'flowers.glb', weight: 0.18 },
    { file: 'flowers-tall.glb', weight: 0.15 },
    { file: 'rocksB_forest.glb', weight: 0.2 },
  ],
  2: [
    { file: 'plant.glb', weight: 0.2 },
    { file: 'plantA_forest.glb', weight: 0.18 },
    { file: 'detail-rocks-large.glb', weight: 0.15 },
    { file: 'flowers.glb', weight: 0.12 },
    { file: 'flowers-tall.glb', weight: 0.1 },
    { file: 'tree_forest.glb', weight: 0.13 },
    { file: 'detail-tree.glb', weight: 0.1 },
    { file: 'detail-crystal-large.glb', weight: 0.07 },
  ],
  3: [
    { file: 'tree-pine.glb', weight: 0.25 },
    { file: 'tree.glb', weight: 0.22 },
    { file: 'detail-tree.glb', weight: 0.18 },
    { file: 'tree_forest.glb', weight: 0.13 },
    { file: 'detail_forest.glb', weight: 0.1 },
    { file: 'detail-rocks-large.glb', weight: 0.12 }, // 신규 (덤불, 큰 나무 사이에 자연스럽게)
  ],
  4: [
    { file: 'tree-pine.glb', weight: 0.3 },
    { file: 'tree.glb', weight: 0.25 },
    { file: 'detail-tree.glb', weight: 0.2 },
    { file: 'detail_forest.glb', weight: 0.15 },
    { file: 'tile-tree-quad.glb', weight: 0.1 },
  ],
};

// ============================================================
// 공용 유틸
// ============================================================
let userSeed = 0;

/**
 * username을 32비트 FNV-1a 해시로 변환해 모듈 시드로 등록.
 * CellDecoration이 profile 로드 후 useEffect로 호출.
 * 호출 안 하면 userSeed=0 (기존과 동일한 결정적 동작).
 */
export function setUserSeed(username: string | undefined | null): void {
  if (!username) {
    userSeed = 0;
    return;
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < username.length; i++) {
    h ^= username.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  userSeed = h >>> 0;
}

function seededRandom(x: number, z: number, level: number): number {
  let h = 2166136261 >>> 0;
  h = Math.imul(h ^ (x & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ (z & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ (level & 0xff), 16777619) >>> 0;
  // username 시드 혼합 — 4바이트 모두 섞기
  h = Math.imul(h ^ (userSeed & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ ((userSeed >>> 8) & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ ((userSeed >>> 16) & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ ((userSeed >>> 24) & 0xff), 16777619) >>> 0;
  return (h >>> 0) / 0x100000000;
}

export function pickBearCells(rows: number, cols: number, bearRate: number): Set<string> {
  const cells = new Set<string>();
  for (let z = 0; z < rows; z++) {
    for (let x = 0; x < cols; x++) {
      if (Math.random() < bearRate) {
        cells.add(`${x},${z}`);
      }
    }
  }
  return cells;
}

function pick(entries: WeightedEntry[], rng: number): WeightedEntry {
  let acc = 0;
  for (const entry of entries) {
    acc += entry.weight;
    if (rng < acc) return entry;
  }
  return entries[entries.length - 1];
}

// 큰 메쉬: 셀 중앙 고정
const CENTER_PLACED = new Set([
  'tree-pine.glb',
  'tree.glb',
  'detail-tree.glb',
  'tree_forest.glb',
  'detail-tree-large.glb',
  'tile-tree-quad.glb',
  'detail_forest.glb',
]);

// 셀 4분할 quadrant (CELL_SIZE 0.18 × 0.2 = ±0.036)
const QUADRANT_OFFSET = CELL_SIZE * 0.2;
const QUADRANTS: { x: number; z: number }[] = [
  { x: -QUADRANT_OFFSET, z: -QUADRANT_OFFSET }, // NW
  { x: +QUADRANT_OFFSET, z: -QUADRANT_OFFSET }, // NE
  { x: -QUADRANT_OFFSET, z: +QUADRANT_OFFSET }, // SW
  { x: +QUADRANT_OFFSET, z: +QUADRANT_OFFSET }, // SE
];

function pickQuadrants(x: number, z: number, level: number, count: number): { x: number; z: number }[] {
  if (count >= 4) return [...QUADRANTS];
  return [...QUADRANTS]
    .map((q, i) => ({ q, key: seededRandom(x + i * 7, z + i * 11, level) }))
    .sort((a, b) => a.key - b.key)
    .slice(0, count)
    .map(({ q }) => q);
}

// ============================================================
// 서브 메쉬
// ============================================================
const SUB_MESH_POOL: string[] = ['grass.glb', 'plantB_forest.glb', 'flowers.glb'];

export interface DecorationChoice {
  path: string;
  scale: number;
  yOffset: number;
  localOffset: { x: number; z: number };
}

function makeSubChoice(
  x: number,
  z: number,
  idx: number,
  level: number,
  isWinter: boolean,
  quadrant: { x: number; z: number },
  meshScales?: MeshScales,
): DecorationChoice {
  const roll = seededRandom(x + 300 + idx * 13, z + 300 + idx * 17, level);
  const originalFile = SUB_MESH_POOL[Math.floor(roll * SUB_MESH_POOL.length)];
  return {
    path: `${BASE}${applyWinter(originalFile, isWinter)}`,
    scale: resolveScale(originalFile, meshScales),
    yOffset: MESH_META[originalFile]?.yOffset ?? 0,
    localOffset: quadrant,
  };
}

function getSubDecorations(
  x: number,
  z: number,
  level: number,
  mainFile: string,
  isWinter: boolean,
  meshScales?: MeshScales,
): DecorationChoice[] {
  if (mainFile === 'tile-tree-quad.glb') return [];

  const { level2, level4 } = DECORATION_PROBABILITIES;
  let count = 0;
  if (level === 2) {
    count = seededRandom(x + 200, z + 200, level) < level2.subRate ? 1 : 0;
  } else if (level === 3) {
    count = 1;
  } else if (level === 4) {
    if (seededRandom(x + 200, z + 200, level) < level4.subRate) {
      count = seededRandom(x + 210, z + 210, level) < level4.twoSubRate ? 2 : 1;
    }
  }

  if (count === 0) return [];
  const quadrants = pickQuadrants(x, z, level, count);
  return quadrants.map((q, i) => makeSubChoice(x, z, i, level, isWinter, q, meshScales));
}

// ============================================================
// Level 3 — 숲 클러스터 분기
// ============================================================
function getLevel3Decorations(x: number, z: number, isWinter: boolean, meshScales?: MeshScales): DecorationChoice[] {
  const { forestClusterRate, forestClusterCount } = DECORATION_PROBABILITIES.level3;
  const patternRoll = seededRandom(x + 500, z + 500, 0);

  if (patternRoll < forestClusterRate) {
    const clusterFile = 'tree-pine-small.glb';
    const positions = pickQuadrants(x, z, 3, forestClusterCount);
    const baseScale = resolveScale(clusterFile, meshScales);
    const meta = MESH_META[clusterFile];
    return positions.map((pos, i) => ({
      path: `${BASE}${applyWinter(clusterFile, isWinter)}`,
      scale: baseScale * (0.9 + seededRandom(x + i, z + i, 3) * 0.2),
      yOffset: meta?.yOffset ?? 0,
      localOffset: pos,
    }));
  }

  // 일반 패턴: 메인 큰 나무 + 서브 1개
  return getNormalDecorations(x, z, 3, isWinter, meshScales);
}

// ============================================================
// 일반 레벨 데코 (1, 2, 3 일반, 4)
// ============================================================
function getNormalDecorations(
  x: number,
  z: number,
  level: number,
  isWinter: boolean,
  meshScales?: MeshScales,
): DecorationChoice[] {
  const entries = LEVEL_MAPS[level];
  if (!entries) return [];

  const rng = seededRandom(x, z, level);
  const chosen = pick(entries, rng);
  const originalFile = chosen.file;
  const displayFile = applyWinter(originalFile, isWinter);

  const mainOffset = CENTER_PLACED.has(originalFile)
    ? { x: 0, z: 0 }
    : {
        x: (seededRandom(x + 400, z, level) - 0.5) * 0.04,
        z: (seededRandom(x, z + 400, level) - 0.5) * 0.04,
      };

  const main: DecorationChoice = {
    path: `${BASE}${displayFile}`,
    scale: resolveScale(originalFile, meshScales),
    yOffset: MESH_META[originalFile]?.yOffset ?? 0,
    localOffset: mainOffset,
  };

  return [main, ...getSubDecorations(x, z, level, originalFile, isWinter, meshScales)];
}

// ============================================================
// 공개 API
// ============================================================
export function getDecorationsForCell(
  x: number,
  z: number,
  level: number,
  isWinter = false,
  meshScales?: MeshScales,
  bearCells?: Set<string>,
  highlight?: { decorationFile: string; scale?: number } | null,
): DecorationChoice[] {
  if (highlight) {
    return [
      {
        path: `${BASE}${highlight.decorationFile}`,
        scale: highlight.scale ?? 0.1,
        yOffset: 0,
        localOffset: { x: 0, z: 0 },
      },
    ];
  }

  // 글로벌 곰 분기 — 세션별 랜덤 좌표
  if (bearCells?.has(`${x},${z}`)) {
    const file = 'character_bear.gltf';
    return [
      {
        path: `${BASE}${file}`,
        scale: resolveScale(file, meshScales),
        yOffset: MESH_META[file]?.yOffset ?? 0,
        localOffset: { x: 0, z: 0 },
      },
    ];
  }

  if (level === 0) {
    const emptyRoll = seededRandom(x, z, 0);
    if (emptyRoll < DECORATION_PROBABILITIES.level0.emptyRate) return [];

    const entries = LEVEL_MAPS[0];
    const totalWeight = entries.reduce((s, e) => s + e.weight, 0);
    const rng = seededRandom(x + 100, z + 100, 0) * totalWeight;
    const chosen = pick(entries, rng);
    return [
      {
        path: `${BASE}${applyWinter(chosen.file, isWinter)}`,
        scale: resolveScale(chosen.file, meshScales),
        yOffset: MESH_META[chosen.file]?.yOffset ?? 0,
        localOffset: { x: 0, z: 0 },
      },
    ];
  }

  if (level === 3) return getLevel3Decorations(x, z, isWinter, meshScales);

  return getNormalDecorations(x, z, level, isWinter, meshScales);
}

export function getRotationForCell(x: number, z: number, level: number): number {
  return seededRandom(x + 137, z + 149, level) * Math.PI * 2;
}

// multi-mesh 경로는 CellDecoration에서 primitive clone으로 처리 → InstancedMesh 제외
const NON_INSTANCED_FILES = new Set([
  'character_bear.gltf',
  'tile-tree-quad.glb',
  'detail_forest.glb',
  'tree_forest.glb',
]);

export const DECORATION_PRELOAD_PATHS: string[] = [
  ...new Set([
    ...Object.values(LEVEL_MAPS)
      .flat()
      .map((e) => e.file)
      .filter((f) => !NON_INSTANCED_FILES.has(f))
      .map((f) => `${BASE}${f}`),
    `${BASE}tree-pine-small.glb`, // 숲 클러스터 전용
  ]),
];
