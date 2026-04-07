'use client';

import { useQueries } from '@tanstack/react-query';

import { destinationsApi, toursApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useDestinationsPageQueries() {
  const [destinationsQuery, toursQuery] = useQueries({
    queries: [
      {
        queryKey: adminQueryKeys.destinations.list(),
        queryFn: () => destinationsApi.list({ limit: '1000' }),
      },
      {
        queryKey: adminQueryKeys.destinations.tours(),
        queryFn: () => toursApi.list({ limit: '1000', page: '1' }),
      },
    ],
  });

  return {
    destinationsQuery,
    toursQuery,
  };
}
