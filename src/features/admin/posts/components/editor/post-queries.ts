'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { postsApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function usePostQuery(slug: string) {
  return useQuery({
    queryKey: adminQueryKeys.posts.detail(slug),
    queryFn: async () => {
      const res = await postsApi.get(slug);
      return res.post ?? res ?? null;
    },
    enabled: !!slug && slug !== 'new',
    staleTime: 30_000,
  });
}

export function useCreatePostMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => postsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.all });
    },
  });
}

export function useUpdatePostMutation(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) => postsApi.update(slug, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.all });
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.detail(slug) });
    },
  });
}

export function useDeletePostMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slug: string) => postsApi.delete(slug),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.posts.all });
    },
  });
}
