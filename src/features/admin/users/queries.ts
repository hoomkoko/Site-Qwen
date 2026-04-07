'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useAdminUsersQuery(page: number) {
  return useQuery({
    queryKey: adminQueryKeys.users.list(page),
    queryFn: () => adminApi.users({ limit: '20', page: String(page) }),
    placeholderData: keepPreviousData,
  });
}
