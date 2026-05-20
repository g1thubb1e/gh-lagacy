import { buildContributionMatrix, dateToMatrixPosition, WEEKS, DAYS_PER_WEEK } from './contributionMatrix';
import type { ContributionCalendar } from '../types/profile';

describe('buildContributionMatrix', () => {
  test('빈 데이터/undefined 입력 시 모든 셀이 0인 7x26 매트릭스를 반환한다', () => {
    const empty = buildContributionMatrix(undefined);
    expect(empty.length).toBe(DAYS_PER_WEEK);
    expect(empty[0].length).toBe(WEEKS);
    expect(empty.flat().every((v) => v === 0)).toBe(true);

    const emptyDays = buildContributionMatrix({
      username: 'a',
      totalContributions: 0,
      days: [],
    });
    expect(emptyDays.flat().every((v) => v === 0)).toBe(true);
  });

  test('오늘 날짜 데이터는 마지막 열에 배치된다 (today=2026-05-18 월요일)', () => {
    // 2026-05-18은 월요일 -> row=1, 같은 주에 속하므로 col=25
    const today = new Date(2026, 4, 18);
    const calendar: ContributionCalendar = {
      username: 'a',
      totalContributions: 5,
      days: [
        { contributionDate: '2026-05-18', contributionCnt: 5, contributionLevel: 'THIRD_QUARTILE' },
      ],
    };
    const m = buildContributionMatrix(calendar, today);
    expect(m[1][25]).toBe(3);
    expect(m.flat().filter((v) => v !== 0).length).toBe(1);
  });

  test('contributionLevel enum이 0~4 숫자로 매핑된다', () => {
    const today = new Date(2026, 4, 18);
    const calendar: ContributionCalendar = {
      username: 'a',
      totalContributions: 10,
      days: [
        { contributionDate: '2026-05-17', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-18', contributionCnt: 3, contributionLevel: 'SECOND_QUARTILE' },
        { contributionDate: '2026-05-19', contributionCnt: 5, contributionLevel: 'THIRD_QUARTILE' },
        { contributionDate: '2026-05-20', contributionCnt: 8, contributionLevel: 'FOURTH_QUARTILE' },
      ],
    };
    const m = buildContributionMatrix(calendar, today);
    expect(m[0][25]).toBe(1); // 일요일
    expect(m[1][25]).toBe(2); // 월요일
    expect(m[2][25]).toBe(3); // 화요일
    expect(m[3][25]).toBe(4); // 수요일
  });

  test('그리드 범위 밖 날짜(26주 이전)는 무시된다', () => {
    const today = new Date(2026, 4, 18);
    const calendar: ContributionCalendar = {
      username: 'a',
      totalContributions: 1,
      days: [
        { contributionDate: '2024-01-01', contributionCnt: 5, contributionLevel: 'FOURTH_QUARTILE' },
      ],
    };
    const m = buildContributionMatrix(calendar, today);
    expect(m.flat().every((v) => v === 0)).toBe(true);
  });

  test('일요일 시작이 정확하다: 2026-05-17(일)은 마지막 주의 row 0', () => {
    const today = new Date(2026, 4, 18); // 월요일
    const calendar: ContributionCalendar = {
      username: 'a',
      totalContributions: 1,
      days: [
        { contributionDate: '2026-05-17', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
      ],
    };
    const m = buildContributionMatrix(calendar, today);
    expect(m[0][25]).toBe(1); // 일요일=row 0, 같은 주=col 25
  });

  test('오늘이 토요일일 때 같은 주가 마지막 열로 위치한다', () => {
    const today = new Date(2026, 4, 23); // 2026-05-23 토요일
    const calendar: ContributionCalendar = {
      username: 'a',
      totalContributions: 1,
      days: [
        { contributionDate: '2026-05-23', contributionCnt: 5, contributionLevel: 'FOURTH_QUARTILE' },
      ],
    };
    const m = buildContributionMatrix(calendar, today);
    expect(m[6][25]).toBe(4); // 토요일=row 6, 마지막 주=col 25
  });
});

describe('dateToMatrixPosition', () => {
  test('오늘 날짜(2026-05-18 월요일)는 마지막 주의 1행(월요일)으로 계산된다', () => {
    const today = new Date(2026, 4, 18);
    const pos = dateToMatrixPosition('2026-05-18', today);
    expect(pos).toEqual({ row: 1, col: 25 });
  });

  test('일요일은 0행으로 계산된다 (2026-05-17 일요일)', () => {
    const today = new Date(2026, 4, 18);
    const pos = dateToMatrixPosition('2026-05-17', today);
    expect(pos).toEqual({ row: 0, col: 25 });
  });

  test('그리드 범위 시작일(26주 전 일요일)이 정확하게 row=0, col=0으로 매핑된다', () => {
    const today = new Date(2026, 4, 18);
    // 2026-05-18이 속한 주의 일요일: 2026-05-17
    // 25주 전 일요일: 2026-05-17 - 25 * 7일 = 2026-05-17 - 175일 = 2025-11-23 일요일
    const pos = dateToMatrixPosition('2025-11-23', today);
    expect(pos).toEqual({ row: 0, col: 0 });
  });

  test('26주 범위 밖의 과거 날짜는 null을 반환한다', () => {
    const today = new Date(2026, 4, 18);
    const pos = dateToMatrixPosition('2025-11-22', today);
    expect(pos).toBeNull();
  });

  test('미래 날짜는 null을 반환한다', () => {
    const today = new Date(2026, 4, 18);
    const pos = dateToMatrixPosition('2026-05-24', today);
    expect(pos).toBeNull();
  });
});
