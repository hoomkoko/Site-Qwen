'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useAdminBookingsQuery(page: number, status?: string, paymentStatus?: string) {
  return useQuery({
    queryKey: adminQueryKeys.bookings.list(page, status, paymentStatus),
    queryFn: () => {
      const params: Record<string, string> = { limit: '25', page: String(page) };

      if (status && status !== 'all') {
        params.status = status;
      }

      if (paymentStatus && paymentStatus !== 'all') {
        params.paymentStatus = paymentStatus;
      }

      return adminApi.bookings(params);
    },
    placeholderData: keepPreviousData,
  });
}
