const BASE = '/models/profile/streak/';

export interface DecorationChoice {
  path: string;
  scale: number;
  yOffset: number;
  localOffset: { x: number; z: number };
}

// Winter swap: basename → winter basename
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

interface WeightedEntry {
  file: string;
  yOffset: number;
  weight: number;
}

// 스케일은 LevelScaleOverrides에서 결정 (Leva 컨트롤 가능)
const LEVEL_MAPS: Record<number, WeightedEntry[]> = {
  // 80% 빈 칸은 getDecorationsForCell에서 처리. 나머지 20%에서 combo를 제외한 17%를 정규화
  0: [
    { file: 'rocks.glb',                yOffset: 0, weight: 10 / 17 },
    { file: 'stones.glb',               yOffset: 0, weight: 5 / 17 },
    { file: 'detail-crystal-large.glb', yOffset: 0, weight: 2 / 17 },
  ],
  1: [
    { file: 'grass.glb',         yOffset: 0, weight: 0.30 },
    { file: 'plantB_forest.glb', yOffset: 0, weight: 0.30 },
    { file: 'rocksB_forest.glb', yOffset: 0, weight: 0.20 },
    { file: 'detail-dirt.glb',   yOffset: 0, weight: 0.20 },
  ],
  2: [
    { file: 'plant.glb',         yOffset: 0, weight: 0.30 },
    { file: 'plantA_forest.glb', yOffset: 0, weight: 0.25 },
    { file: 'rocksA_forest.glb', yOffset: 0, weight: 0.20 },
    { file: 'detail-rocks.glb',  yOffset: 0, weight: 0.15 },
    { file: 'flowers.glb',       yOffset: 0, weight: 0.10 },
  ],
  3: [
    { file: 'tree-pine-small.glb',    yOffset: 0, weight: 0.30 },
    { file: 'tree_forest.glb',        yOffset: 0, weight: 0.25 },
    { file: 'flowers-tall.glb',       yOffset: 0, weight: 0.20 },
    { file: 'detail-tree.glb',        yOffset: 0, weight: 0.15 },
    { file: 'detail-rocks-large.glb', yOffset: 0, weight: 0.10 },
  ],
  4: [
    { file: 'tree-pine.glb',         yOffset: 0, weight: 0.35 },
    { file: 'tree.glb',              yOffset: 0, weight: 0.25 },
    { file: 'detail-tree-large.glb', yOffset: 0, weight: 0.25 },
    { file: 'tile-tree-quad.glb',    yOffset: 0, weight: 0.10 },
    { file: 'character_bear.gltf',   yOffset: 0, weight: 0.05 },
  ],
};

// 기본 스케일 (Leva 미사용 시 폴백)
export const DEFAULT_LEVEL_SCALES = {
  level1: 0.08,
  level2: 0.09,
  level3: 0.1,
  level4: 0.12,
} as const;

export type LevelScales = typeof DEFAULT_LEVEL_SCALES;

function seededRandom(x: number, z: number, level: number): number {
  let h = 2166136261 >>> 0;
  h = Math.imul(h ^ (x & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ (z & 0xff), 16777619) >>> 0;
  h = Math.imul(h ^ (level & 0xff), 16777619) >>> 0;
  return (h >>> 0) / 0x100000000;
}

function pick(entries: WeightedEntry[], rng: number): WeightedEntry {
  let acc = 0;
  for (const entry of entries) {
    acc += entry.weight;
    if (rng < acc) return entry;
  }
  return entries[entries.length - 1];
}

function applyWinter(file: string, isWinter: boolean): string {
  return isWinter && WINTER_SWAPS[file] ? WINTER_SWAPS[file] : file;
}

function makeSubLocalOffset(x: number, z: number, idx: number): { x: number; z: number } {
  const r1 = seededRandom(x + 300 + idx * 13, z, 0);
  const r2 = seededRandom(x, z + 400 + idx * 17, 0);
  const range = 0.05;
  return { x: (r1 - 0.5) * 2 * range, z: (r2 - 0.5) * 2 * range };
}

const SUB_CANDIDATES: WeightedEntry[] = [
  { file: 'grass.glb',         yOffset: 0, weight: 0.40 },
  { file: 'plantB_forest.glb', yOffset: 0, weight: 0.35 },
  { file: 'rocksB_forest.glb', yOffset: 0, weight: 0.25 },
];

function makeSubMesh(
  x: number, z: number, seedOffset: number, level: number,
  isWinter: boolean, scales: LevelScales,
): DecorationChoice {
  const rng = seededRandom(x + 500 + seedOffset * 7, z + 500 + seedOffset * 11, level);
  const chosen = pick(SUB_CANDIDATES, rng);
  const file = applyWinter(chosen.file, isWinter);
  const scaleKey = `level${level}` as keyof LevelScales;
  const baseScale = scales[scaleKey] ?? DEFAULT_LEVEL_SCALES[scaleKey];
  return {
    path: `${BASE}${file}`,
    scale: baseScale * 0.65,
    yOffset: chosen.yOffset,
    localOffset: makeSubLocalOffset(x, z, seedOffset),
  };
}

function getSubDecorations(
  x: number, z: number, level: number,
  isWinter: boolean, scales: LevelScales,
): DecorationChoice[] {
  const subRoll = seededRandom(x + 200, z + 200, level);

  switch (level) {
    case 2:
      return subRoll < 0.50 ? [makeSubMesh(x, z, 0, level, isWinter, scales)] : [];
    case 3:
      return [makeSubMesh(x, z, 0, level, isWinter, scales)];
    case 4: {
      const count = subRoll < 0.40 ? 2 : 1;
      return Array.from({ length: count }, (_, i) =>
        makeSubMesh(x + i * 7, z + i * 11, i, level, isWinter, scales),
      );
    }
    default:
      return [];
  }
}

export function getDecorationsForCell(
  x: number,
  z: number,
  level: number,
  isWinter = false,
  scales: LevelScales = DEFAULT_LEVEL_SCALES,
): DecorationChoice[] {
  if (level === 0) {
    const emptyRoll = seededRandom(x, z, 0);
    if (emptyRoll < 0.80) return [];

    // 크리스탈 + 돌 조합 (전체 3% = 비어있지 않은 20% 중 15%)
    const comboRoll = seededRandom(x + 1, z + 1, 0);
    if (comboRoll < 0.15) {
      const crystalFile = applyWinter('detail-crystal.glb', isWinter);
      const scale = scales.level1;
      return [
        { path: `${BASE}${crystalFile}`, scale,        yOffset: 0, localOffset: { x: 0,    z: 0    } },
        { path: `${BASE}rocks.glb`,      scale: scale * 0.7, yOffset: 0, localOffset: { x: 0.04, z: 0.03 } },
      ];
    }

    const rng = seededRandom(x + 50, z + 50, 0);
    const chosen = pick(LEVEL_MAPS[0], rng);
    const file = applyWinter(chosen.file, isWinter);
    return [{ path: `${BASE}${file}`, scale: scales.level1, yOffset: chosen.yOffset, localOffset: { x: 0, z: 0 } }];
  }

  const entries = LEVEL_MAPS[level];
  if (!entries) return [];

  const rng = seededRandom(x, z, level);
  const chosen = pick(entries, rng);
  const file = applyWinter(chosen.file, isWinter);

  const scaleKey = `level${level}` as keyof LevelScales;
  const scale = scales[scaleKey] ?? DEFAULT_LEVEL_SCALES[scaleKey];

  const main: DecorationChoice = {
    path: `${BASE}${file}`,
    scale,
    yOffset: chosen.yOffset,
    localOffset: { x: 0, z: 0 },
  };

  return [main, ...getSubDecorations(x, z, level, isWinter, scales)];
}

export function getRotationForCell(x: number, z: number, level: number): number {
  return seededRandom(x + 137, z + 149, level) * Math.PI * 2;
}

// detail-crystal.glb는 combo 케이스에만 사용되어 LEVEL_MAPS에 없으므로 별도 추가
export const DECORATION_PRELOAD_PATHS: string[] = [
  ...new Set([
    ...Object.values(LEVEL_MAPS)
      .flat()
      .map((e) => e.file)
      .filter((f) => f !== 'character_bear.gltf')
      .map((f) => `${BASE}${f}`),
    `${BASE}detail-crystal.glb`,
  ]),
];
