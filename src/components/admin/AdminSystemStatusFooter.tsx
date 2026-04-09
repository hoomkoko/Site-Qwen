'use client';

import { useQuery } from '@tanstack/react-query';
import { Database, Mail, RefreshCw } from 'lucide-react';

import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, systemApi } from '@/lib/api-client';
import { cn } from '@/lib/utils';

function getTone(state: 'healthy' | 'warning' | 'quiet') {
  switch (state) {
    case 'healthy':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'warning':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

function StatusPill({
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
    <div className={cn('rounded-2xl border px-3 py-2', getTone(state))}>
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide uppercase">
        <Icon className="size-3.5" />
        {label}
      </div>
      <p className="mt-1 text-xs">{value}</p>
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
    <div className="grid gap-2">
      <StatusPill
        icon={Database}
        label="DB"
        value={
          dbState === 'healthy'
            ? `Connected${healthQuery.data?.dbLatencyMs ? ` • ${healthQuery.data.dbLatencyMs}ms` : ''}`
            : healthQuery.data
              ? 'Degraded'
              : 'Checking'
        }
        state={dbState}
      />
      <StatusPill
        icon={Mail}
        label="Email"
        value={emailJob?.status ? emailJob.status.toLowerCase() : 'Idle'}
        state={emailState}
      />
      <StatusPill
        icon={RefreshCw}
        label="Sync"
        value={ratesJob?.status || reviewsJob?.status ? 'Recent activity tracked' : 'Idle'}
        state={syncState}
      />
    </div>
  );
}
