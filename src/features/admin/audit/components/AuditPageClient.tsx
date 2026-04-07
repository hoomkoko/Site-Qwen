'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import AuditScreen from '@/components/admin/screens/AuditScreen';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAuditLogsQuery } from '@/features/admin/audit/queries';

export default function AuditPageClient() {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const queryClient = useQueryClient();
  const auditQuery = useAuditLogsQuery(page, actionFilter, typeFilter);

  const refreshAudit = async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.audit.all });
  };

  if (auditQuery.isPending) {
    return <AdminLoadingState label="Loading audit logs..." />;
  }

  if (auditQuery.error) {
    return (
      <AdminErrorState
        title="Audit logs unavailable"
        message="The system history could not be loaded."
        onRetry={() => {
          void refreshAudit();
        }}
      />
    );
  }

  return (
    <AuditScreen
      auditLogs={(auditQuery.data?.data ?? []).map((log) => ({
        ...log,
        userId: log.userId ?? undefined,
        userName: log.userName ?? undefined,
        userEmail: log.userEmail ?? undefined,
        targetType: log.targetType ?? undefined,
        targetId: log.targetId ?? undefined,
        ipAddress: log.ipAddress ?? undefined,
        details:
          typeof log.details === 'string'
            ? log.details
            : log.details
              ? JSON.stringify(log.details)
              : undefined,
      }))}
      auditPage={page}
      auditTotal={auditQuery.data?.pagination?.total ?? 0}
      setAuditPage={setPage}
      auditActionFilter={actionFilter}
      setAuditActionFilter={(value) => {
        setPage(1);
        setActionFilter(value);
      }}
      auditTypeFilter={typeFilter}
      setAuditTypeFilter={(value) => {
        setPage(1);
        setTypeFilter(value);
      }}
    />
  );
}
