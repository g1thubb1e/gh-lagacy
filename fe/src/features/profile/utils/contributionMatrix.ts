import type { ContributionCalendar, ContributionLevel } from '../types/profile';
import { CELL_SIZE } from '../../../constants/constants';

const LEVEL_MAP: Record<ContributionLevel, number> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

export const WEEKS = 26;
export const DAYS_PER_WEEK = 7;

/**
 * 컨트리뷰션 캘린더를 7행(요일) x 26열(주차) 매트릭스로 변환.
 * - 그리드 마지막 열(col = WEEKS - 1)이 "오늘이 속한 주"
 * - 일요일 = row 0, 토요일 = row 6 (GitHub 기본 스타일)
 * - 데이터 없는 날은 0
 * - today 파라미터는 테스트 결정성을 위해 주입 (기본값 new Date())
 */
export function buildContributionMatrix(
  calendar: ContributionCalendar | undefined,
  today: Date = new Date(),
): number[][] {
  const matrix: number[][] = Array.from(
    { length: DAYS_PER_WEEK },
    () => Array.from({ length: WEEKS }, () => 0),
  );

  if (!calendar || !calendar.days || calendar.days.length === 0) {
    return matrix;
  }

  const todayCopy = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayDayOfWeek = todayCopy.getDay(); // 0=일, 6=토
  const lastSunday = new Date(todayCopy);
  lastSunday.setDate(todayCopy.getDate() - todayDayOfWeek);

  const gridStart = new Date(lastSunday);
  gridStart.setDate(lastSunday.getDate() - (WEEKS - 1) * DAYS_PER_WEEK);

  for (const day of calendar.days) {
    const [y, m, d] = day.contributionDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);

    const diffMs = date.getTime() - gridStart.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 0 || diffDays >= WEEKS * DAYS_PER_WEEK) continue;

    const col = Math.floor(diffDays / DAYS_PER_WEEK);
    const row = diffDays % DAYS_PER_WEEK;

    matrix[row][col] = LEVEL_MAP[day.contributionLevel] ?? 0;
  }

  return matrix;
}

export function dateToMatrixPosition(
  dateStr: string,
  today: Date = new Date(),
): { row: number; col: number } | null {
  const todayCopy = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayDayOfWeek = todayCopy.getDay();
  const lastSunday = new Date(todayCopy);
  lastSunday.setDate(todayCopy.getDate() - todayDayOfWeek);

  const gridStart = new Date(lastSunday);
  gridStart.setDate(lastSunday.getDate() - (WEEKS - 1) * DAYS_PER_WEEK);

  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);

  const diffMs = date.getTime() - gridStart.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0 || diffDays >= WEEKS * DAYS_PER_WEEK) {
    return null;
  }

  const col = Math.floor(diffDays / DAYS_PER_WEEK);
  const row = diffDays % DAYS_PER_WEEK;

  return { row, col };
}

/**
 * 그리드 (row, col) → 월드 좌표 (x, z)
 * ContributionGrid의 startX/startZ 계산과 동일한 로직
 */
export function cellToWorldPosition(
  row: number,
  col: number,
  offsetX = 0,
): { x: number; z: number } {
  const startX = -(WEEKS * CELL_SIZE) / 2 + offsetX + CELL_SIZE / 2;
  const startZ = -(DAYS_PER_WEEK * CELL_SIZE) / 2 + CELL_SIZE / 2;
  return {
    x: startX + col * CELL_SIZE,
    z: startZ + row * CELL_SIZE,
  };
}

/**
 * 월드 좌표 (x, z) → 그리드 (row, col), 범위 밖이면 null
 */
export function worldPositionToCell(
  x: number,
  z: number,
  offsetX = 0,
): { row: number; col: number } | null {
  const startX = -(WEEKS * CELL_SIZE) / 2 + offsetX + CELL_SIZE / 2;
  const startZ = -(DAYS_PER_WEEK * CELL_SIZE) / 2 + CELL_SIZE / 2;
  const col = Math.round((x - startX) / CELL_SIZE);
  const row = Math.round((z - startZ) / CELL_SIZE);
  if (col < 0 || col >= WEEKS || row < 0 || row >= DAYS_PER_WEEK) return null;
  return { row, col };
}
