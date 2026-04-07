'use client';

import { useQuery } from '@tanstack/react-query';

import { destinationsApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useDestinationsPageQueries() {
  const destinationsQuery = useQuery({
    queryKey: adminQueryKeys.destinations.list(),
    queryFn: () => destinationsApi.list({ limit: '1000' }),
  });

  return {
    destinationsQuery,
  };
}
