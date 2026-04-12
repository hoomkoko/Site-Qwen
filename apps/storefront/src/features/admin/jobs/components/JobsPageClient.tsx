'use client';

import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Clock, Loader2, RotateCcw, XCircle } from 'lucide-react';

import { adminJobCatalog, type AdminJobKey } from '@/features/admin/jobs/lib/admin-job-catalog';
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminPageScaffold,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { adminApi, type AdminJobRunRecord } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from '@/components/Toast';

function statusBadge(status: string) {
  switch (status) {
    case 'RUNNING':
      return (
        <Badge variant="outline" className="border-blue-300 bg-blue-50 text-blue-700">
          <Loader2 className="mr-1 size-3 animate-spin" />
          Running
        </Badge>
      );
    case 'COMPLETED':
      return (
        <Badge variant="outline" className="border-green-300 bg-green-50 text-green-700">
          <CheckCircle className="mr-1 size-3" />
          Completed
        </Badge>
      );
    case 'FAILED':
      return (
        <Badge variant="destructive">
          <XCircle className="mr-1 size-3" />
          Failed
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-muted-foreground">
          <Clock className="mr-1 size-3" />
          Idle
        </Badge>
      );
  }
}

function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString() : '-';
}

async function runAdminJob(jobKey: AdminJobKey) {
  switch (jobKey) {
    case 'sync-rates':
      return adminApi.syncRates();
    case 'sync-reviews':
      return adminApi.syncExternalReviews();
    case 'process-emails':
      return adminApi.processEmails();
    case 'process-catalog-releases':
      return adminApi.processCatalogReleases();
    default:
      throw new Error(`Unsupported admin job: ${jobKey}`);
  }
}

export default function JobsPageClient() {
  const queryClient = useQueryClient();
  const [runningKeys, setRunningKeys] = useState<Set<AdminJobKey>>(new Set());

  const jobsQuery = useQuery({
    queryKey: adminQueryKeys.jobs.list(),
    queryFn: () => adminApi.jobs(),
  });

  const refreshJobs = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.jobs.all }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.dashboard.all }),
    ]);
  };

  const latestByJobKey = jobsQuery.data?.latestByJobKey ?? {};
  const recentRuns = jobsQuery.data?.runs ?? [];

  const stats = useMemo(
    () => [
      {
        label: 'Runs tracked',
        value: jobsQuery.data?.counts?.total ?? 0,
        icon: Clock,
        hint: 'Persisted job history available across admin sessions',
      },
      {
        label: 'Running now',
        value: jobsQuery.data?.counts?.running ?? 0,
        icon: Loader2,
        hint: 'Background operations currently in-flight',
      },
      {
        label: 'Failed runs',
        value: jobsQuery.data?.counts?.failed ?? 0,
        icon: XCircle,
        hint: 'Recent failures that may need retry or investigation',
      },
      {
        label: 'Completed runs',
        value: jobsQuery.data?.counts?.completed ?? 0,
        icon: CheckCircle,
        hint: 'Successful admin-triggered jobs in the recent history window',
      },
    ],
    [jobsQuery.data?.counts]
  );

  const handleRunJob = async (jobKey: AdminJobKey) => {
    setRunningKeys((current) => new Set(current).add(jobKey));

    try {
      await runAdminJob(jobKey);
      toast('Job started and recorded in the sync history.', 'success');
      await refreshJobs();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Failed to run the selected job.', 'error');
      await refreshJobs();
    } finally {
      setRunningKeys((current) => {
        const next = new Set(current);
        next.delete(jobKey);
        return next;
      });
    }
  };

  if (jobsQuery.isPending) {
    return <AdminLoadingState label="Loading jobs and sync history..." />;
  }

  if (jobsQuery.error) {
    return (
      <AdminErrorState
        title="Jobs center unavailable"
        message="The persisted background job history could not be loaded right now."
        onRetry={() => {
          void refreshJobs();
        }}
      />
    );
  }

  return (
    <AdminPageScaffold
      eyebrow="Automation"
      title="Jobs & Sync Center"
      description="Trigger admin operations and review their persisted history, outcomes, and retry posture from one durable control center."
      meta={
        <>
          <Badge variant="secondary">{adminJobCatalog.length} runnable jobs</Badge>
          <Badge variant="outline">{recentRuns.length} recent runs</Badge>
        </>
      }
      actions={
        <Button variant="outline" onClick={() => void refreshJobs()}>
          Refresh history
        </Button>
      }
    >
      <AdminStatsStrip items={stats} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {adminJobCatalog.map((job) => {
          const latestRun = latestByJobKey[job.key] as AdminJobRunRecord | null | undefined;
          const Icon = job.icon;
          const isRunning = runningKeys.has(job.key);

          return (
            <Card key={job.key} className="admin-panel-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Icon className="size-4" />
                  {job.label}
                </CardTitle>
                <CardDescription>{job.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  {statusBadge(isRunning ? 'RUNNING' : (latestRun?.status ?? 'IDLE'))}
                  <span className="text-muted-foreground text-xs">
                    Last run: {formatDate(latestRun?.startedAt)}
                  </span>
                </div>

                <div className="grid gap-1 text-sm text-slate-600">
                  <span>Started by: {latestRun?.startedByEmail ?? '-'}</span>
                  <span>Completed: {formatDate(latestRun?.completedAt)}</span>
                  <span>Records touched: {latestRun?.recordsTouched ?? '-'}</span>
                  <span className="truncate">
                    Failure reason: {latestRun?.failureReason ?? 'No recent failure'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={isRunning}
                    aria-label={
                      latestRun?.status === 'FAILED' ? `Retry ${job.label}` : `Run ${job.label}`
                    }
                    onClick={() => {
                      void handleRunJob(job.key);
                    }}
                  >
                    {isRunning ? (
                      <>
                        <Loader2 className="mr-1 size-3 animate-spin" />
                        Running...
                      </>
                    ) : latestRun?.status === 'FAILED' ? (
                      <>
                        <RotateCcw className="mr-1 size-3" />
                        Retry
                      </>
                    ) : (
                      <>
                        <RotateCcw className="mr-1 size-3" />
                        Run now
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="admin-panel-card">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>
            Durable job history across admin sessions, including outcomes, timings, and retry
            context.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {recentRuns.length === 0 ? (
            <AdminEmptyState
              icon={Clock}
              title="No persisted jobs yet"
              description="Run one of the sync actions above to start the shared operational history."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Job</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Started By</TableHead>
                  <TableHead>Started At</TableHead>
                  <TableHead>Completed At</TableHead>
                  <TableHead>Records</TableHead>
                  <TableHead>Failure Reason</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRuns.map((run) => {
                  const isRunning = runningKeys.has(run.jobKey as AdminJobKey);
                  return (
                    <TableRow key={run.id}>
                      <TableCell className="font-medium">{run.jobLabel}</TableCell>
                      <TableCell>{statusBadge(isRunning ? 'RUNNING' : run.status)}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {run.startedByEmail ?? '-'}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(run.startedAt)}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDate(run.completedAt)}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {run.recordsTouched ?? '-'}
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-xs truncate text-sm">
                        {run.failureReason ?? '-'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isRunning}
                          aria-label={`Retry ${run.jobLabel}`}
                          onClick={() => {
                            void handleRunJob(run.jobKey as AdminJobKey);
                          }}
                        >
                          Retry
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AdminPageScaffold>
  );
}
