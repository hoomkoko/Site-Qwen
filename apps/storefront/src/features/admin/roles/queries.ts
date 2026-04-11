'use client';

import { useQuery } from '@tanstack/react-query';

import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi } from '@/lib/api-client';

export function useAdminRolesQuery() {
  return useQuery({
    queryKey: adminQueryKeys.roles.detail(),
    queryFn: () => adminApi.roles(),
    staleTime: 30_000,
  });
}
