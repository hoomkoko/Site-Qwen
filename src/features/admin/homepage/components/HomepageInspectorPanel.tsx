'use client';

import {
  AdminChangeHistoryPanel,
  AdminEntityCompleteness,
} from '@/features/admin/shared/components';
import type { AdminEntityCompletenessReport } from '@/features/admin/shared/lib/entity-completeness';

export interface HomepageInspectorPanelProps {
  canReadAudit: boolean;
  draftCounts: {
    featuredTours: number;
    featuredReviews: number;
    visibleDestinations: number;
  };
  homepageCompleteness: AdminEntityCompletenessReport;
  readiness: {
    status: string;
    blockers: string[];
    warnings: string[];
  };
}

export function HomepageInspectorPanel({
  canReadAudit,
  draftCounts,
  homepageCompleteness,
  readiness,
}: HomepageInspectorPanelProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">Release snapshot</p>
        <div className="mt-4 space-y-3">
          {[
            ['Status', readiness.status],
            ['Blockers', String(readiness.blockers.length)],
            ['Warnings', String(readiness.warnings.length)],
            ['Featured tours', String(draftCounts.featuredTours)],
            ['Featured reviews', String(draftCounts.featuredReviews)],
            ['Visible destinations', String(draftCounts.visibleDestinations)],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="font-medium text-slate-900 capitalize">{value}</span>
            </div>
          ))}
        </div>
      </div>

      <AdminEntityCompleteness
        report={homepageCompleteness}
        title="Production readiness"
        description="Check whether the homepage configuration is ready for live merchandising before you publish."
      />

      {canReadAudit ? (
        <AdminChangeHistoryPanel
          targetType="Homepage"
          entityLabel="homepage"
          description="Recent homepage draft saves, publishes, and rollbacks recorded by the admin system."
        />
      ) : null}
    </div>
  );
}
