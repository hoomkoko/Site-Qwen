'use client';

import { useQueries } from '@tanstack/react-query';

import { adminApi, postsApi, reviewsApi, toursApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useDashboardQueries() {
  const [statsQuery, bookingsQuery, reviewsQuery, postsQuery, toursQuery] = useQueries({
    queries: [
      {
        queryKey: adminQueryKeys.dashboard.summary(),
        queryFn: () => adminApi.stats(),
      },
      {
        queryKey: adminQueryKeys.dashboard.bookings(),
        queryFn: () => adminApi.bookings({ limit: '10', page: '1' }),
      },
      {
        queryKey: adminQueryKeys.dashboard.reviews(),
        queryFn: () => reviewsApi.list({ limit: '5', page: '1' }),
      },
      {
        queryKey: adminQueryKeys.dashboard.posts(),
        queryFn: () => postsApi.list({ limit: '5', page: '1' }),
      },
      {
        queryKey: adminQueryKeys.dashboard.tours(),
        queryFn: () => toursApi.list({ limit: '5', page: '1' }),
      },
    ],
  });

  return {
    statsQuery,
    bookingsQuery,
    reviewsQuery,
    postsQuery,
    toursQuery,
  };
}
