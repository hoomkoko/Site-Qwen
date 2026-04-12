'use client';

import { useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function usePostsQuery(params?: Record<string, string>) {
  return useQuery({
    queryKey: adminQueryKeys.posts.list(params ?? {}),
    queryFn: () => adminApi.posts({ limit: '200', ...params }),
  });
}
