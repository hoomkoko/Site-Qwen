'use client';

import { useQuery } from '@tanstack/react-query';

import { postsApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function usePostsQuery() {
  return useQuery({
    queryKey: adminQueryKeys.posts.list(),
    queryFn: () => postsApi.list({ limit: '200' }),
  });
}
