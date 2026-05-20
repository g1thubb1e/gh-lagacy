import type { ContributionCalendar } from '../types/profile';

export interface ContributionStats {
  totalContributions: number;       // 총 컨트리뷰션
  longestStreak: number;            // 최장 연속 일수
  currentStreak: number;            // 현재 연속 일수 (오늘부터 역순, 오늘 0커밋이면 어제부터 역산)
  activeDays: number;               // 활동일 수 (contributionCnt > 0)
  restDays: number;                 // 휴식일 수 (contributionCnt === 0)
  peakDay: {                        // 최고 기여일
    date: string;                   // YYYY-MM-DD
    count: number;
  } | null;                         // days 비어있으면 null
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * 컨트리뷰션 데이터를 바탕으로 다양한 통계 수치를 계산합니다.
 * @param calendar 컨트리뷰션 캘린더 데이터
 * @param today 계산의 기준이 되는 오늘 날짜 (테스트용 주입 가능)
 */
export function calculateContributionStats(
  calendar: ContributionCalendar | undefined,
  today: Date = new Date(),
): ContributionStats {
  const defaultStats: ContributionStats = {
    totalContributions: 0,
    longestStreak: 0,
    currentStreak: 0,
    activeDays: 0,
    restDays: 0,
    peakDay: null,
  };

  if (!calendar) {
    return defaultStats;
  }

  const { totalContributions, days } = calendar;

  if (!days || days.length === 0) {
    return {
      ...defaultStats,
      totalContributions,
    };
  }

  // 1. days 날짜 기준 오름차순 정렬
  const sortedDays = [...days].sort((a, b) =>
    a.contributionDate.localeCompare(b.contributionDate)
  );

  // 2. activeDays, restDays 계산
  const activeDays = sortedDays.filter((d) => d.contributionCnt > 0).length;
  const restDays = sortedDays.filter((d) => d.contributionCnt === 0).length;

  // 3. peakDay 계산 (동률 시 가장 최근 날짜 선택)
  let peakDay: { date: string; count: number } | null = null;
  for (const day of sortedDays) {
    if (!peakDay || day.contributionCnt >= peakDay.count) {
      peakDay = {
        date: day.contributionDate,
        count: day.contributionCnt,
      };
    }
  }

  // 4. longestStreak 계산
  const activeDaysList = sortedDays.filter((d) => d.contributionCnt > 0);
  let longestStreak = 0;
  let currentStreakTemp = 0;
  let prevDate: Date | null = null;

  for (const day of activeDaysList) {
    const currentDate = parseLocalDate(day.contributionDate);
    if (prevDate === null) {
      currentStreakTemp = 1;
    } else {
      const diffMs = currentDate.getTime() - prevDate.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        currentStreakTemp++;
      } else {
        longestStreak = Math.max(longestStreak, currentStreakTemp);
        currentStreakTemp = 1;
      }
    }
    prevDate = currentDate;
  }

  if (activeDaysList.length > 0) {
    longestStreak = Math.max(longestStreak, currentStreakTemp);
  }

  // 5. currentStreak 계산
  const todayCopy = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const activeDatesSet = new Set(
    activeDaysList.map((d) => d.contributionDate)
  );

  let currentStreak = 0;
  const todayStr = formatDate(todayCopy);

  if (activeDatesSet.has(todayStr)) {
    // 오늘이 활동일인 경우: 오늘부터 역산
    let checkDate = new Date(todayCopy);
    while (activeDatesSet.has(formatDate(checkDate))) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
  } else {
    // 오늘이 휴식일인 경우: 어제부터 역산
    let checkDate = new Date(todayCopy);
    checkDate.setDate(checkDate.getDate() - 1);
    while (activeDatesSet.has(formatDate(checkDate))) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
  }

  return {
    totalContributions,
    longestStreak,
    currentStreak,
    activeDays,
    restDays,
    peakDay,
  };
}
