'use client';

import { useQuery } from '@tanstack/react-query';

import { locationsApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useLocationsQuery() {
  return useQuery({
    queryKey: adminQueryKeys.locations.list(),
    queryFn: () => locationsApi.list(),
  });
}
