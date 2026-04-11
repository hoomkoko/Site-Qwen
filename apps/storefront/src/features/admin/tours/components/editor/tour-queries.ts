'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toursApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useTourQuery(tourId: string) {
  return useQuery({
    queryKey: adminQueryKeys.tours.detail(tourId),
    queryFn: () => toursApi.get(tourId),
    enabled: !!tourId,
    staleTime: 30_000,
  });
}

export function useCreateTourMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => toursApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all });
    },
  });
}

export function useUpdateTourMutation(tourId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => toursApi.update(tourId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.detail(tourId) });
    },
  });
}

export function usePublishTourMutation(tourId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => toursApi.update(tourId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.all });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.tours.detail(tourId) });
    },
  });
}

export function useTourOptionsCountQuery(tourId: string) {
  return useQuery({
    queryKey: ['admin', 'tours', tourId, 'options-count'],
    queryFn: async () => {
      const res = await toursApi.get(tourId);
      const tour = res?.tour ?? res;
      return tour?.options?.length ?? 0;
    },
    enabled: !!tourId,
    staleTime: 60_000,
  });
}

export function useTourCategoriesQuery() {
  return useQuery({
    queryKey: ['admin', 'tours', 'categories'],
    queryFn: async () => {
      const res = await toursApi.list({ limit: '500', page: '1' });
      return res.tours ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useGalleryListQuery() {
  return useQuery({
    queryKey: adminQueryKeys.gallery.list(),
    queryFn: () => ({ images: [] }),
    staleTime: 5 * 60 * 1000,
  });
}
