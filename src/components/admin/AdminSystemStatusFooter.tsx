'use client';

import { useQuery } from '@tanstack/react-query';
import { Database, Mail, RefreshCw } from 'lucide-react';

import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, systemApi } from '@/lib/api-client';

function getTone(state: 'healthy' | 'warning' | 'quiet') {
  switch (state) {
    case 'healthy':
      return 'bg-emerald-500';
    case 'warning':
      return 'bg-amber-500';
    default:
      return 'bg-slate-300';
  }
}

function StatusRow({
  icon: Icon,
  label,
  value,
  state,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  state: 'healthy' | 'warning' | 'quiet';
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <div className="flex items-center gap-2 text-slate-600">
        <span className={`inline-flex size-2 rounded-full ${getTone(state)}`} aria-hidden="true" />
        <Icon className="size-3.5 text-slate-400" />
        <span className="font-medium">{label}</span>
      </div>
      <span className="text-right text-slate-500">{value}</span>
    </div>
  );
}

export default function AdminSystemStatusFooter() {
  const healthQuery = useQuery({
    queryKey: adminQueryKeys.shell.systemHealth(),
    queryFn: () => systemApi.health(),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });
  const jobsQuery = useQuery({
    queryKey: adminQueryKeys.jobs.list(),
    queryFn: () => adminApi.jobs(),
    staleTime: 30_000,
    refetchInterval: 30_000,
  });

  const latestByJobKey = jobsQuery.data?.latestByJobKey ?? {};
  const emailJob = latestByJobKey['process-emails'];
  const ratesJob = latestByJobKey['sync-rates'];
  const reviewsJob = latestByJobKey['sync-reviews'];

  const dbState =
    healthQuery.data?.status === 'ok' && healthQuery.data.database === 'connected'
      ? 'healthy'
      : healthQuery.data
        ? 'warning'
        : 'quiet';
  const emailState =
    emailJob?.status === 'FAILED'
      ? 'warning'
      : emailJob?.status === 'COMPLETED'
        ? 'healthy'
        : 'quiet';
  const syncState =
    ratesJob?.status === 'FAILED' || reviewsJob?.status === 'FAILED'
      ? 'warning'
      : ratesJob?.status === 'COMPLETED' || reviewsJob?.status === 'COMPLETED'
        ? 'healthy'
        : 'quiet';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500 uppercase">
          System health
        </p>
        <span className="text-[11px] text-slate-400">Live</span>
      </div>
      <div className="grid gap-2">
        <StatusRow
          icon={Database}
          label="DB"
          value={
            dbState === 'healthy'
              ? `Connected${healthQuery.data?.dbLatencyMs ? ` - ${healthQuery.data.dbLatencyMs}ms` : ''}`
              : healthQuery.data
                ? 'Degraded'
                : 'Checking'
          }
          state={dbState}
        />
        <StatusRow
          icon={Mail}
          label="Email"
          value={emailJob?.status ? emailJob.status.toLowerCase() : 'Idle'}
          state={emailState}
        />
        <StatusRow
          icon={RefreshCw}
          label="Sync"
          value={ratesJob?.status || reviewsJob?.status ? 'Recent activity tracked' : 'Idle'}
          state={syncState}
        />
      </div>
    </div>
  );
}
