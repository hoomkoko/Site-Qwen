'use client';

import { useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useHomepageQuery() {
  return useQuery({
    queryKey: adminQueryKeys.homepage.detail(),
    queryFn: () => adminApi.homepage(),
  });
}
