import { useQuery } from '@tanstack/react-query';
import {
  getMyProfile,
  getMyRepositories,
  getMyMostPopularRepository,
  getMyContributionCalendar,
} from '../../../api/profileApi';

export const useMyProfile = () =>
  useQuery({
    queryKey: ['profile', 'me'],
    queryFn: async () => (await getMyProfile()).data,
    staleTime: 1000 * 60 * 5,
  });

export const useMyRepositories = (page = 0, size = 6) =>
  useQuery({
    queryKey: ['profile', 'me', 'repositories', page, size],
    queryFn: async () => (await getMyRepositories(page, size)).data,
    staleTime: 1000 * 60 * 5,
  });

export const useMyMostPopularRepository = () =>
  useQuery({
    queryKey: ['profile', 'me', 'most-popular'],
    queryFn: async () => (await getMyMostPopularRepository()).data,
    staleTime: 1000 * 60 * 5,
  });

export const useMyContributionCalendar = () =>
  useQuery({
    queryKey: ['profile', 'me', 'contribution-calendar'],
    queryFn: async () => (await getMyContributionCalendar()).data,
    staleTime: 1000 * 60 * 5,
  });
