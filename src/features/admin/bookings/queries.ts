'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useAdminBookingsQuery(page: number) {
  return useQuery({
    queryKey: adminQueryKeys.bookings.list(page),
    queryFn: () => adminApi.bookings({ limit: '25', page: String(page) }),
    placeholderData: keepPreviousData,
  });
}
