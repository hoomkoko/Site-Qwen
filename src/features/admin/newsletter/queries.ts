'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useNewsletterQuery(params: Record<string, string>) {
  return useQuery({
    queryKey: adminQueryKeys.newsletter.list(params),
    queryFn: () => adminApi.newsletter(params),
    placeholderData: keepPreviousData,
  });
}
