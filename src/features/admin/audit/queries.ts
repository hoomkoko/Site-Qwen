'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useAuditLogsQuery(params: Record<string, string>, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: adminQueryKeys.audit.list(params),
    queryFn: () => adminApi.auditLogs(params),
    placeholderData: keepPreviousData,
    enabled: options?.enabled,
  });
}
