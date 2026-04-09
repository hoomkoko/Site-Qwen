'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export interface UsersFilters {
  page: number;
  role?: string;
  accountType?: string;
  engagement?: string;
  joinedAfter?: string;
  q?: string;
}

export function useAdminUsersQuery(filters: UsersFilters) {
  const params: Record<string, string> = {
    page: String(filters.page),
    limit: '20',
  };

  if (filters.role && filters.role !== 'all') params.role = filters.role;
  if (filters.accountType && filters.accountType !== 'all')
    params.accountType = filters.accountType;
  if (filters.engagement && filters.engagement !== 'all') params.engagement = filters.engagement;
  if (filters.joinedAfter) params.joinedAfter = filters.joinedAfter;
  if (filters.q) params.q = filters.q;

  return useQuery({
    queryKey: adminQueryKeys.users.list(params),
    queryFn: () => adminApi.users(params),
    placeholderData: keepPreviousData,
  });
}
