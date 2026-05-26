import { useMemo } from 'react';
import { useMyContributionCalendar } from './useProfile';
import { buildContributionMatrix } from '../utils/contributionMatrix';

interface ContributionData {
  data: number[][];
  isLoading: boolean;
  error: Error | null;
}

export default function useContributionData(): ContributionData {
  const { data: calendar, isLoading, error } = useMyContributionCalendar();
  const data = useMemo(() => buildContributionMatrix(calendar), [calendar]);
  return { data, isLoading, error: error as Error | null };
}
