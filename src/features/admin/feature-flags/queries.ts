'use client';

import { useQuery } from '@tanstack/react-query';

import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi } from '@/lib/api-client';

export function useAdminFeatureFlagsQuery() {
  return useQuery({
    queryKey: adminQueryKeys.featureFlags.list(),
    queryFn: () => adminApi.featureFlags(),
    staleTime: 15_000,
  });
}
