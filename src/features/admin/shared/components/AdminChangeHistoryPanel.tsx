'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AdminDiffPreview } from '@/features/admin/shared/components/AdminDiffPreview';
import { AdminEntityDrawer } from '@/features/admin/shared/components/AdminEntityDrawer';
import {
  extractAuditDiffPayload,
  formatAdminAuditActionLabel,
  getAdminAuditSeverityTone,
} from '@/features/admin/shared/lib/admin-audit';
import { adminRoutes, resolveAdminTargetHref } from '@/features/admin/shared/lib/admin-routes';
import { useAuditLogsQuery } from '@/features/admin/audit/queries';

function formatDateTime(value?: string) {
  return value ? new Date(value).toLocaleString() : 'Unknown time';
}

function buildAuditHref(targetType: string, targetId?: string | null) {
  const params = new URLSearchParams({ targetType });

  if (targetId) {
    params.set('targetId', targetId);
  }

  return `${adminRoutes.audit()}?${params.toString()}`;
}

export function AdminChangeHistoryPanel({
  title = 'Change history',
  description = 'Review the latest admin actions recorded for this entity.',
  targetType,
  targetId,
  entityLabel,
  limit = 6,
}: {
  title?: string;
  description?: string;
  targetType: string;
  targetId?: string | null;
  entityLabel: string;
  limit?: number;
}) {
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  const params = useMemo(() => {
    const nextParams: Record<string, string> = {
      page: '1',
      limit: String(limit),
      targetType,
    };

    if (targetId) {
      nextParams.targetId = targetId;
    }

    return nextParams;
  }, [limit, targetId, targetType]);

  const auditQuery = useAuditLogsQuery(params, {
    enabled: Boolean(targetType),
  });

  const logs = useMemo(() => auditQuery.data?.data ?? [], [auditQuery.data?.data]);
  const selectedLog = useMemo(
    () => logs.find((log) => log.id === selectedLogId) ?? null,
    [logs, selectedLogId]
  );

  return (
    <>
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href={buildAuditHref(targetType, targetId)}>Open audit console</Link>
            </Button>
          </div>

          <div className="divide-y divide-slate-100">
            {auditQuery.isPending ? (
              <div className="px-5 py-8 text-sm text-slate-500">Loading recorded changes...</div>
            ) : auditQuery.error ? (
              <div className="px-5 py-8 text-sm text-rose-600">
                Change history could not be loaded right now.
              </div>
            ) : logs.length === 0 ? (
              <div className="px-5 py-8 text-sm text-slate-500">
                No recorded changes for {entityLabel} yet.
              </div>
            ) : (
              logs.map((log) => (
                <button
                  key={log.id}
                  type="button"
                  className="flex w-full flex-col gap-3 px-5 py-4 text-left transition hover:bg-slate-50"
                  onClick={() => setSelectedLogId(log.id)}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {formatAdminAuditActionLabel(log.action)}
                        </p>
                        <Badge className={getAdminAuditSeverityTone(log.action)} variant="outline">
                          {log.action}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">
                        {log.userEmail || 'Unknown actor'} on {formatDateTime(log.createdAt)}
                      </p>
                    </div>
                    <Badge variant="outline">Inspect</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{log.targetType || targetType}</span>
                    {log.targetId ? <span>ID: {log.targetId}</span> : null}
                    {log.requestId ? (
                      <span className="font-mono">req: {log.requestId.slice(0, 8)}</span>
                    ) : null}
                  </div>
                </button>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <AdminEntityDrawer
        open={Boolean(selectedLog)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLogId(null);
          }
        }}
        title={selectedLog ? formatAdminAuditActionLabel(selectedLog.action) : 'Change detail'}
        description={selectedLog?.userEmail || undefined}
        footer={
          selectedLog ? (
            <Button variant="outline" asChild>
              <Link href={resolveAdminTargetHref(selectedLog)}>Open target area</Link>
            </Button>
          ) : null
        }
      >
        {selectedLog ? (
          <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Actor</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Email: {selectedLog.userEmail || 'Unknown actor'}</span>
                  <span>User ID: {selectedLog.userId || 'No user id'}</span>
                  <span>IP: {selectedLog.ip || 'No IP logged'}</span>
                  {selectedLog.requestId ? (
                    <span className="font-mono text-xs text-slate-400">
                      Request ID: {selectedLog.requestId}
                    </span>
                  ) : null}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Target</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Type: {selectedLog.targetType || 'System'}</span>
                  <span>ID: {selectedLog.targetId || 'No target id'}</span>
                  <span>Created at: {formatDateTime(selectedLog.createdAt)}</span>
                </div>
              </div>
            </div>

            <AdminDiffPreview
              title="Stored metadata"
              before={extractAuditDiffPayload(selectedLog).before}
              after={extractAuditDiffPayload(selectedLog).after}
            />
          </div>
        ) : null}
      </AdminEntityDrawer>
    </>
  );
}
