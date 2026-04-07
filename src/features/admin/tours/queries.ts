'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { toursApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useToursQuery(page: number) {
  return useQuery({
    queryKey: adminQueryKeys.tours.list(page),
    queryFn: () => toursApi.list({ limit: '20', page: String(page) }),
    placeholderData: keepPreviousData,
  });
}
