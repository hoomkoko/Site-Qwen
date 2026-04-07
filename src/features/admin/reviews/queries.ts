'use client';

import { keepPreviousData, useQueries } from '@tanstack/react-query';

import { adminApi, toursApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useReviewsPageQueries(params: Record<string, string>) {
  const [reviewsQuery, toursQuery] = useQueries({
    queries: [
      {
        queryKey: adminQueryKeys.reviews.list(params),
        queryFn: () => adminApi.reviews(params),
        placeholderData: keepPreviousData,
      },
      {
        queryKey: adminQueryKeys.reviews.tours(),
        queryFn: () => toursApi.list({ limit: '1000', page: '1' }),
      },
    ],
  });

  return {
    reviewsQuery,
    toursQuery,
  };
}
