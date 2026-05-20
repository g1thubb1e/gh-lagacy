import { describe, test, expect } from 'vitest';
import { calculateContributionStats } from './contributionStats';
import type { ContributionCalendar } from '../types/profile';

describe('calculateContributionStats', () => {
  // 1. calendar undefined → 전부 0, peakDay null
  test('calendar가 undefined인 경우 모든 수치를 0으로 반환하고 peakDay는 null로 반환한다', () => {
    const stats = calculateContributionStats(undefined);
    expect(stats).toEqual({
      totalContributions: 0,
      longestStreak: 0,
      currentStreak: 0,
      activeDays: 0,
      restDays: 0,
      peakDay: null,
    });
  });

  // 2. days 빈 배열 → 전부 0, peakDay null (단 totalContributions는 calendar 값)
  test('days가 빈 배열인 경우 totalContributions는 calendar의 값을 유지하고 다른 수치는 0, peakDay는 null을 반환한다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 42,
      days: [],
    };
    const stats = calculateContributionStats(calendar);
    expect(stats).toEqual({
      totalContributions: 42,
      longestStreak: 0,
      currentStreak: 0,
      activeDays: 0,
      restDays: 0,
      peakDay: null,
    });
  });

  // 3. 단일 활동일 → longestStreak 1, peakDay 정확
  test('단일 활동일만 존재하는 경우 longestStreak은 1이며, peakDay는 해당 활동일이다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 5,
      days: [
        { contributionDate: '2026-05-15', contributionCnt: 5, contributionLevel: 'THIRD_QUARTILE' },
      ],
    };
    const stats = calculateContributionStats(calendar, new Date(2026, 4, 20));
    expect(stats.longestStreak).toBe(1);
    expect(stats.peakDay).toEqual({
      date: '2026-05-15',
      count: 5,
    });
  });

  // 4. 연속 3일 활동 후 휴식 → longestStreak 3
  test('연속 3일 활동 후 휴식하는 경우 longestStreak은 3이다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 6,
      days: [
        { contributionDate: '2026-05-10', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-11', contributionCnt: 2, contributionLevel: 'SECOND_QUARTILE' },
        { contributionDate: '2026-05-12', contributionCnt: 3, contributionLevel: 'THIRD_QUARTILE' },
        { contributionDate: '2026-05-13', contributionCnt: 0, contributionLevel: 'NONE' },
      ],
    };
    const stats = calculateContributionStats(calendar, new Date(2026, 4, 20));
    expect(stats.longestStreak).toBe(3);
  });

  // 5. 중간에 끊긴 streak: [3일 연속] - [1일 휴식] - [5일 연속] → longestStreak 5
  test('중간에 끊긴 streak이 있을 때 [3일 연속] - [1일 휴식] - [5일 연속] 구조에서 longestStreak은 5이다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 15,
      days: [
        // 3일 연속
        { contributionDate: '2026-05-01', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-02', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-03', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        // 1일 휴식
        { contributionDate: '2026-05-04', contributionCnt: 0, contributionLevel: 'NONE' },
        // 5일 연속
        { contributionDate: '2026-05-05', contributionCnt: 2, contributionLevel: 'SECOND_QUARTILE' },
        { contributionDate: '2026-05-06', contributionCnt: 2, contributionLevel: 'SECOND_QUARTILE' },
        { contributionDate: '2026-05-07', contributionCnt: 2, contributionLevel: 'SECOND_QUARTILE' },
        { contributionDate: '2026-05-08', contributionCnt: 2, contributionLevel: 'SECOND_QUARTILE' },
        { contributionDate: '2026-05-09', contributionCnt: 2, contributionLevel: 'SECOND_QUARTILE' },
      ],
    };
    const stats = calculateContributionStats(calendar, new Date(2026, 4, 20));
    expect(stats.longestStreak).toBe(5);
  });

  // 6. currentStreak: today가 활동일이고 어제도 활동일 → 카운트에 today 포함
  test('today가 활동일이고 어제도 활동일인 경우 currentStreak 카운트에 today를 포함한다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 3,
      days: [
        { contributionDate: '2026-05-18', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-19', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-20', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
      ],
    };
    const today = new Date(2026, 4, 20); // 2026-05-20
    const stats = calculateContributionStats(calendar, today);
    expect(stats.currentStreak).toBe(3);
  });

  // 7. currentStreak: today가 휴식일이고 어제까지 활동 → today 제외, 어제부터 역산
  test('today가 휴식일이고 어제까지 연속 활동을 한 경우 today를 제외하고 어제부터 역산하여 currentStreak을 계산한다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 2,
      days: [
        { contributionDate: '2026-05-18', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-19', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-20', contributionCnt: 0, contributionLevel: 'NONE' },
      ],
    };
    const today = new Date(2026, 4, 20); // 2026-05-20
    const stats = calculateContributionStats(calendar, today);
    expect(stats.currentStreak).toBe(2);
  });

  // 8. currentStreak: today와 today-1 모두 휴식일 → 0
  test('today와 어제(today-1)가 모두 휴식일인 경우 currentStreak은 0이다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 1,
      days: [
        { contributionDate: '2026-05-17', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-18', contributionCnt: 0, contributionLevel: 'NONE' },
        { contributionDate: '2026-05-19', contributionCnt: 0, contributionLevel: 'NONE' },
        { contributionDate: '2026-05-20', contributionCnt: 0, contributionLevel: 'NONE' },
      ],
    };
    const today = new Date(2026, 4, 20); // 2026-05-20
    const stats = calculateContributionStats(calendar, today);
    expect(stats.currentStreak).toBe(0);
  });

  // 9. peakDay 동률 시 가장 최근 날짜 선택
  test('peakDay 기여 횟수가 동률인 경우 가장 최근의 날짜를 peakDay로 선택한다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 15,
      days: [
        { contributionDate: '2026-05-10', contributionCnt: 5, contributionLevel: 'FOURTH_QUARTILE' },
        { contributionDate: '2026-05-12', contributionCnt: 5, contributionLevel: 'FOURTH_QUARTILE' },
        { contributionDate: '2026-05-11', contributionCnt: 5, contributionLevel: 'FOURTH_QUARTILE' },
      ],
    };
    const stats = calculateContributionStats(calendar, new Date(2026, 4, 20));
    expect(stats.peakDay).toEqual({
      date: '2026-05-12',
      count: 5,
    });
  });

  // 10. days 순서가 뒤섞여 있어도 정확히 계산
  test('days 배열의 날짜 순서가 뒤섞여 있더라도 정확하게 정렬하여 통계를 계산한다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 3,
      days: [
        { contributionDate: '2026-05-12', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-10', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-11', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
      ],
    };
    const stats = calculateContributionStats(calendar, new Date(2026, 4, 20));
    expect(stats.longestStreak).toBe(3);
    expect(stats.activeDays).toBe(3);
  });

  // 11. activeDays + restDays === days.length
  test('activeDays와 restDays의 합은 days.length와 일치한다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 5,
      days: [
        { contributionDate: '2026-05-10', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-11', contributionCnt: 0, contributionLevel: 'NONE' },
        { contributionDate: '2026-05-12', contributionCnt: 3, contributionLevel: 'THIRD_QUARTILE' },
        { contributionDate: '2026-05-13', contributionCnt: 0, contributionLevel: 'NONE' },
        { contributionDate: '2026-05-14', contributionCnt: 5, contributionLevel: 'FOURTH_QUARTILE' },
      ],
    };
    const stats = calculateContributionStats(calendar, new Date(2026, 4, 20));
    expect(stats.activeDays).toBe(3);
    expect(stats.restDays).toBe(2);
    expect(stats.activeDays + stats.restDays).toBe(calendar.days.length);
  });

  // 추가 예외 검증 (today보다 미래 날짜는 무시)
  test('today보다 미래 날짜의 컨트리뷰션은 currentStreak 계산에서 제외(무시)된다', () => {
    const calendar: ContributionCalendar = {
      username: 'testuser',
      totalContributions: 4,
      days: [
        { contributionDate: '2026-05-19', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-20', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' },
        { contributionDate: '2026-05-21', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' }, // 미래
        { contributionDate: '2026-05-22', contributionCnt: 1, contributionLevel: 'FIRST_QUARTILE' }, // 미래
      ],
    };
    const today = new Date(2026, 4, 20); // 2026-05-20
    const stats = calculateContributionStats(calendar, today);
    // 오늘(20일)과 어제(19일) 활동일만 카운트하여 currentStreak은 2여야 한다. (21일, 22일 무시)
    expect(stats.currentStreak).toBe(2);
  });
});
