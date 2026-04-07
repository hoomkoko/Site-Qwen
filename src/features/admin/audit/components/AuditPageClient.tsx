'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Download, ExternalLink, History, ShieldAlert, UserRound } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  AdminDataTable,
  AdminDiffPreview,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAuditLogsQuery } from '@/features/admin/audit/queries';
import { type AdminAuditLog } from '@/lib/api-client';

function formatDateTime(value?: string) {
  return value ? new Date(value).toLocaleString() : 'N/A';
}

function severityTone(action: string) {
  if (action.includes('DELETE') || action.includes('FAILED')) {
    return 'border-rose-200 bg-rose-50 text-rose-700';
  }

  if (action.includes('UPDATE') || action.includes('PUBLISH')) {
    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  return 'border-slate-200 bg-slate-100 text-slate-700';
}

function resolveAdminLink(log: AdminAuditLog) {
  switch (log.targetType) {
    case 'Tour':
      return log.targetId ? `/admin/add-tour?id=${log.targetId}` : '/admin/tours';
    case 'Post':
      return log.targetId ? `/admin/add-post?id=${log.targetId}` : '/admin/posts';
    case 'Booking':
      return '/admin/bookings';
    case 'Review':
      return '/admin/reviews';
    case 'User':
      return '/admin/users';
    case 'Destination':
      return '/admin/destinations';
    case 'TourLocation':
      return '/admin/locations';
    case 'GalleryImage':
      return '/admin/gallery';
    default:
      return '/admin';
  }
}

function getDiffPayload(log: AdminAuditLog) {
  const metadata = log.metadata ?? undefined;

  if (!metadata) {
    return { before: undefined, after: undefined };
  }

  const candidate = metadata as Record<string, unknown>;

  if (candidate.before || candidate.after) {
    return {
      before:
        candidate.before && typeof candidate.before === 'object'
          ? (candidate.before as Record<string, unknown>)
          : undefined,
      after:
        candidate.after && typeof candidate.after === 'object'
          ? (candidate.after as Record<string, unknown>)
          : undefined,
    };
  }

  if ('oldRole' in candidate || 'newRole' in candidate) {
    return {
      before: { role: candidate.oldRole },
      after: { role: candidate.newRole },
    };
  }

  return {
    before: {},
    after: candidate,
  };
}

export default function AuditPageClient() {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [actorFilter, setActorFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [nowTimestamp] = useState(() => Date.now());
  const queryClient = useQueryClient();
  const auditParams = useMemo(() => {
    const params: Record<string, string> = {
      page: String(page),
      limit: '50',
    };

    if (actionFilter !== 'all') {
      params.action = actionFilter;
    }

    if (typeFilter !== 'all') {
      params.targetType = typeFilter;
    }

    if (actorFilter.trim()) {
      params.actor = actorFilter.trim();
    }

    if (sourceFilter !== 'all') {
      params.sourceTag = sourceFilter;
    }

    if (dateFrom) {
      params.dateFrom = dateFrom;
    }

    if (dateTo) {
      params.dateTo = dateTo;
    }

    return params;
  }, [actionFilter, actorFilter, dateFrom, dateTo, page, sourceFilter, typeFilter]);
  const auditQuery = useAuditLogsQuery(auditParams);

  const refreshAudit = async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.audit.all });
  };

  const logs = useMemo(() => auditQuery.data?.data ?? [], [auditQuery.data?.data]);
  const filteredLogs = logs;

  const selectedLog = useMemo(
    () => filteredLogs.find((log) => log.id === selectedLogId) ?? null,
    [filteredLogs, selectedLogId]
  );

  const actionOptions = useMemo(
    () =>
      Array.from(new Set(logs.map((log) => log.action))).sort((left, right) =>
        left.localeCompare(right)
      ),
    [logs]
  );
  const typeOptions = useMemo(
    () =>
      Array.from(
        new Set(
          logs.map((log) => log.targetType).filter((value): value is string => Boolean(value))
        )
      ).sort((left, right) => left.localeCompare(right)),
    [logs]
  );
  const sourceOptions = useMemo(
    () =>
      Array.from(
        new Set(logs.map((log) => log.sourceTag).filter((value): value is string => Boolean(value)))
      ).sort((left, right) => left.localeCompare(right)),
    [logs]
  );

  const columns = useMemo<ColumnDef<AdminAuditLog>[]>(
    () => [
      {
        header: 'Actor',
        accessorKey: 'userEmail',
        cell: ({ row }) => (
          <div className="flex min-w-[14rem] flex-col gap-1">
            <span className="font-semibold text-slate-900">
              {row.original.userEmail || 'Unknown actor'}
            </span>
            <span className="text-xs text-slate-500">{row.original.userId || 'No user id'}</span>
          </div>
        ),
      },
      {
        header: 'Action',
        accessorKey: 'action',
        cell: ({ row }) => (
          <Badge className={severityTone(row.original.action)} variant="outline">
            {row.original.action}
          </Badge>
        ),
      },
      {
        header: 'Target',
        id: 'target',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-slate-900">
              {row.original.targetType || 'System'}
            </span>
            <span className="text-xs text-slate-500">
              {row.original.targetId || 'No target id'}
            </span>
          </div>
        ),
      },
      {
        header: 'Source',
        id: 'source',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 text-sm text-slate-600">
            <span>{row.original.sourceTag || 'No source tag'}</span>
            <span className="text-xs text-slate-500">{row.original.ip || 'No IP logged'}</span>
            <span className="text-xs text-slate-500">{formatDateTime(row.original.createdAt)}</span>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedLogId(row.original.id)}>
              Open
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link href={resolveAdminLink(row.original)}>
                <ExternalLink data-icon="inline-start" />
                Target
              </Link>
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  if (auditQuery.isPending) {
    return <AdminLoadingState label="Loading audit logs..." />;
  }

  if (auditQuery.error) {
    return (
      <AdminErrorState
        title="Audit logs unavailable"
        message="The system history console could not be loaded."
        onRetry={() => {
          void refreshAudit();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="Audit Console"
          description="Inspect actor history, trace operational changes, and review stored metadata for critical admin actions."
          meta={
            <>
              <Badge variant="secondary">
                {auditQuery.data?.pagination?.total ?? 0} total log entries
              </Badge>
              <Badge variant="outline">{filteredLogs.length} entries in current view</Badge>
            </>
          }
          actions={
            <Button
              variant="outline"
              onClick={() => {
                exportCSV(
                  'audit-log.csv',
                  ['Actor', 'Action', 'Target Type', 'Target ID', 'IP', 'Created At'],
                  filteredLogs.map((log) => [
                    log.userEmail || '',
                    log.action,
                    log.targetType || '',
                    log.targetId || '',
                    log.ip || '',
                    log.createdAt || '',
                  ])
                );
              }}
            >
              <Download data-icon="inline-start" />
              Export CSV
            </Button>
          }
        />

        <AdminStatsStrip
          items={[
            {
              label: 'Destructive actions',
              value: logs.filter((log) => log.action.includes('DELETE')).length,
              icon: ShieldAlert,
              hint: 'Deletes and other high-risk actions on this page',
            },
            {
              label: 'Actor coverage',
              value: logs.filter((log) => Boolean(log.userEmail)).length,
              icon: UserRound,
              hint: 'Entries with an attributed actor email',
            },
            {
              label: 'Recent activity',
              value: logs.filter((log) => {
                if (!log.createdAt) {
                  return false;
                }

                return nowTimestamp - new Date(log.createdAt).getTime() <= 7 * 24 * 60 * 60 * 1000;
              }).length,
              icon: History,
              hint: 'Entries created in the last 7 days',
            },
          ]}
          className="xl:grid-cols-3 2xl:grid-cols-3"
        />

        <AdminFiltersBar>
          <select
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
            value={actionFilter}
            onChange={(event) => {
              setPage(1);
              setActionFilter(event.target.value);
            }}
          >
            <option value="all">All actions</option>
            {actionOptions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>

          <select
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
            value={typeFilter}
            onChange={(event) => {
              setPage(1);
              setTypeFilter(event.target.value);
            }}
          >
            <option value="all">All targets</option>
            {typeOptions.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <Input
            value={actorFilter}
            onChange={(event) => {
              setPage(1);
              setActorFilter(event.target.value);
            }}
            placeholder="Filter by actor email"
            className="w-[14rem]"
          />

          <select
            className="border-input bg-background h-10 rounded-md border px-3 text-sm"
            value={sourceFilter}
            onChange={(event) => {
              setPage(1);
              setSourceFilter(event.target.value);
            }}
          >
            <option value="all">All sources</option>
            {sourceOptions.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>

          <Input
            type="date"
            value={dateFrom}
            onChange={(event) => {
              setPage(1);
              setDateFrom(event.target.value);
            }}
            className="w-[11rem]"
          />

          <Input
            type="date"
            value={dateTo}
            onChange={(event) => {
              setPage(1);
              setDateTo(event.target.value);
            }}
            className="w-[11rem]"
          />
        </AdminFiltersBar>

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={filteredLogs}
              emptyMessage="No audit entries match the current filters."
            />
            <PaginationBar
              page={page}
              total={auditQuery.data?.pagination?.total ?? 0}
              perPage={50}
              onPageChange={setPage}
            />
          </CardContent>
        </Card>
      </section>

      <AdminEntityDrawer
        open={Boolean(selectedLog)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedLogId(null);
          }
        }}
        title={selectedLog?.action || 'Audit entry'}
        description={selectedLog?.userEmail || undefined}
        footer={
          selectedLog ? (
            <Button variant="outline" asChild>
              <Link href={resolveAdminLink(selectedLog)}>
                <ExternalLink data-icon="inline-start" />
                Open target area
              </Link>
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
              before={getDiffPayload(selectedLog).before}
              after={getDiffPayload(selectedLog).after}
            />
          </div>
        ) : null}
      </AdminEntityDrawer>
    </>
  );
}
