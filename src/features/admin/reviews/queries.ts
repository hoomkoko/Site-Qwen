'use client';

import { keepPreviousData, useQueries } from '@tanstack/react-query';

import { reviewsApi, toursApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useReviewsPageQueries(page: number) {
  const [reviewsQuery, toursQuery] = useQueries({
    queries: [
      {
        queryKey: adminQueryKeys.reviews.list(page),
        queryFn: () => reviewsApi.list({ limit: '20', page: String(page) }),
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
