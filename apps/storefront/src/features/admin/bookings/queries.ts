'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useAdminBookingsQuery(params: Record<string, string>) {
  return useQuery({
    queryKey: adminQueryKeys.bookings.list(params),
    queryFn: () => adminApi.bookings(params),
    placeholderData: keepPreviousData,
  });
}
