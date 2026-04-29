// src/features/useContributionData.ts

import { useState, useMemo } from 'react';

interface ContributionData {
  data: number[][];
  isLoading: boolean;
  error: Error | null;
}

export default function useContributionData(): ContributionData {
  const [isLoading] = useState(false);
  const [error] = useState<Error | null>(null);

  const data = useMemo(
    () => Array.from({ length: 7 }, () => Array.from({ length: 26 }, () => Math.floor(Math.random() * 5))),
    [],
  );

  return { data, isLoading, error };
}
