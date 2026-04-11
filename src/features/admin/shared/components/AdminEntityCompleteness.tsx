'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  type AdminEntityCompletenessReport,
  type AdminEntityCompletenessStatus,
} from '@/features/admin/shared/lib/entity-completeness';

function statusDot(status: AdminEntityCompletenessStatus) {
  switch (status) {
    case 'ready':
      return 'bg-emerald-500';
    case 'warning':
      return 'bg-amber-500';
    default:
      return 'bg-rose-500';
  }
}

function statusLabel(status: AdminEntityCompletenessStatus) {
  switch (status) {
    case 'ready':
      return 'Ready';
    case 'warning':
      return 'Warnings';
    default:
      return 'Blocked';
  }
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
  const [expanded, setExpanded] = useState(false);

  const hasIssues =
    report.missingCriticalFields.length > 0 || report.missingRecommendedFields.length > 0;

  return (
    <section className={cn('rounded-xl border border-slate-200 bg-white', className)}>
      <div className="flex items-start gap-3 px-4 py-4">
        <span
          className={cn('mt-1 inline-flex size-2 rounded-full', statusDot(report.status))}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-slate-900">{title}</p>
              <span
                className={cn(
                  'text-xs font-semibold',
                  report.status === 'blocked'
                    ? 'text-rose-700'
                    : report.status === 'warning'
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                )}
              >
                {statusLabel(report.status)}
              </span>
            </div>
            {description ? <p className="text-xs leading-5 text-slate-500">{description}</p> : null}
          </div>

          <div className="grid grid-cols-3 gap-3 text-sm">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                Score
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{report.score}%</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                Required
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {report.requiredComplete}/{report.requiredTotal}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                Recommended
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900">
                {report.recommendedComplete}/{report.recommendedTotal}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Progress value={report.score} className="h-1.5 bg-slate-100" />
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="text-slate-500">
                {report.missingCriticalFields.length} blocker
                {report.missingCriticalFields.length === 1 ? '' : 's'}
              </span>
              <span className="text-slate-500">
                {report.missingRecommendedFields.length} recommendation
                {report.missingRecommendedFields.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </div>

        {hasIssues ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 px-2 text-xs"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
          >
            {expanded ? (
              <>
                Hide
                <ChevronUp className="size-3.5" />
              </>
            ) : (
              <>
                Checklist
                <ChevronDown className="size-3.5" />
              </>
            )}
          </Button>
        ) : null}
      </div>

      {expanded && hasIssues ? (
        <div className="border-t border-slate-100 px-4 py-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {report.missingCriticalFields.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.12em] text-rose-700 uppercase">
                  Launch blockers
                </p>
                <ul className="space-y-2">
                  {report.missingCriticalFields.map((field) => (
                    <li key={field} className="text-sm text-slate-600">
                      - {field}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {report.missingRecommendedFields.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.12em] text-amber-700 uppercase">
                  Recommended next
                </p>
                <ul className="space-y-2">
                  {report.missingRecommendedFields.map((field) => (
                    <li key={field} className="text-sm text-slate-600">
                      - {field}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
