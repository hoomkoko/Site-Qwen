import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  type AdminEntityCompletenessReport,
  type AdminEntityCompletenessStatus,
} from '@/features/admin/shared/lib/entity-completeness';

function statusTone(status: AdminEntityCompletenessStatus) {
  switch (status) {
    case 'ready':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'warning':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    default:
      return 'border-rose-200 bg-rose-50 text-rose-700';
  }
}

function listTone(kind: 'critical' | 'recommended') {
  return kind === 'critical'
    ? 'border-rose-200 bg-rose-50/70 text-rose-800'
    : 'border-amber-200 bg-amber-50/70 text-amber-800';
}

export function AdminEntityCompleteness({
  report,
  title = 'Production readiness',
  description,
  className,
}: {
  report: AdminEntityCompletenessReport;
  title?: string;
  description?: string;
  className?: string;
}) {
  return (
    <div className={cn('rounded-3xl border border-slate-200 bg-white p-6 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-sm text-slate-500">{description || report.summary}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={statusTone(report.status)} variant="outline">
            {report.status}
          </Badge>
          <Badge variant="secondary">{report.score}%</Badge>
        </div>
      </div>

      <div className="mt-5">
        <Progress value={report.score} className="h-2.5 bg-slate-100" />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium tracking-[0.12em] text-slate-500 uppercase">Score</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{report.score}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium tracking-[0.12em] text-slate-500 uppercase">Critical</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {report.requiredComplete}/{report.requiredTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium tracking-[0.12em] text-slate-500 uppercase">
            Recommended
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {report.recommendedComplete}/{report.recommendedTotal}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className={cn('rounded-2xl border p-4', listTone('critical'))}>
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold">Launch blockers</h4>
            <Badge variant="outline">{report.missingCriticalFields.length}</Badge>
          </div>
          {report.missingCriticalFields.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm">
              {report.missingCriticalFields.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm">All critical fields are ready.</p>
          )}
        </div>

        <div className={cn('rounded-2xl border p-4', listTone('recommended'))}>
          <div className="flex items-center justify-between gap-3">
            <h4 className="text-sm font-semibold">Recommended next</h4>
            <Badge variant="outline">{report.missingRecommendedFields.length}</Badge>
          </div>
          {report.missingRecommendedFields.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm">
              {report.missingRecommendedFields.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm">No recommended gaps remain.</p>
          )}
        </div>
      </div>
    </div>
  );
}
