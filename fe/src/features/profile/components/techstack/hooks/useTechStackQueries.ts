import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getAllTechStacks, getMyTechStacks, updateMyTechStacks } from '../api/techStackApi';

const STALE_MS = 1000 * 60 * 25;

export const useAllTechStacks = () =>
  useQuery({
    queryKey: ['techStacks', 'all'],
    queryFn: getAllTechStacks,
    staleTime: STALE_MS,
  });

export const useMyTechStacks = () =>
  useQuery({
    queryKey: ['techStacks', 'me'],
    queryFn: getMyTechStacks,
    staleTime: STALE_MS,
  });

export const useUpdateMyTechStacks = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateMyTechStacks,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['techStacks', 'me'] });
    },
  });
};
