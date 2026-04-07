'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { newsletterApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useNewsletterQuery(page: number) {
  return useQuery({
    queryKey: adminQueryKeys.newsletter.list(page),
    queryFn: () => newsletterApi.list({ limit: '50', page: String(page) }),
    placeholderData: keepPreviousData,
  });
}
