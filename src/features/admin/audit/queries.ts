'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { adminApi } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';

export function useAuditLogsQuery(page: number, action: string, targetType: string) {
  return useQuery({
    queryKey: adminQueryKeys.audit.list(page, action, targetType),
    queryFn: () => {
      const params: Record<string, string> = {
        page: String(page),
        limit: '50',
      };

      if (action) {
        params.action = action;
      }

      if (targetType) {
        params.targetType = targetType;
      }

      return adminApi.auditLogs(params);
    },
    placeholderData: keepPreviousData,
  });
}
