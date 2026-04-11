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
      return 'bg-amber-400';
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
    <div className={cn('rounded-lg border border-slate-200 bg-white', className)}>
      {/* Compact summary row */}
      <div className="flex items-center gap-3 px-4 py-3">
        <span
          className={cn('inline-block size-2 shrink-0 rounded-full', statusDot(report.status))}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <span className="text-sm font-medium text-slate-800">{title}</span>
          {description ? <span className="ml-2 text-xs text-slate-400">{description}</span> : null}
        </div>
        <div className="flex shrink-0 items-center gap-3 text-xs text-slate-500">
          <span>
            <span className="font-semibold text-slate-800">{report.score}%</span> complete
          </span>
          <span
            className={cn(
              'font-medium',
              report.status === 'blocked'
                ? 'text-rose-600'
                : report.status === 'warning'
                  ? 'text-amber-600'
                  : 'text-emerald-600'
            )}
          >
            {statusLabel(report.status)}
          </span>
          {report.missingCriticalFields.length > 0 ? (
            <span className="text-rose-600">
              {report.missingCriticalFields.length} blocker
              {report.missingCriticalFields.length !== 1 ? 's' : ''}
            </span>
          ) : null}
          {report.missingRecommendedFields.length > 0 ? (
            <span className="text-amber-600">
              {report.missingRecommendedFields.length} recommended
            </span>
          ) : null}
        </div>
        {hasIssues ? (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? (
              <>
                Hide <ChevronUp className="size-3.5" />
              </>
            ) : (
              <>
                Checklist <ChevronDown className="size-3.5" />
              </>
            )}
          </Button>
        ) : null}
      </div>

      {/* Progress bar */}
      <div className="px-4 pb-3">
        <Progress value={report.score} className="h-1.5 bg-slate-100" />
      </div>

      {/* Expandable checklist */}
      {expanded && hasIssues ? (
        <div className="border-t border-slate-100 px-4 py-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {report.missingCriticalFields.length > 0 ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-rose-700">Launch blockers</p>
                <ul className="space-y-1">
                  {report.missingCriticalFields.map((field) => (
                    <li key={field} className="text-xs text-slate-600">
                      · {field}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {report.missingRecommendedFields.length > 0 ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-amber-700">Recommended next</p>
                <ul className="space-y-1">
                  {report.missingRecommendedFields.map((field) => (
                    <li key={field} className="text-xs text-slate-600">
                      · {field}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
