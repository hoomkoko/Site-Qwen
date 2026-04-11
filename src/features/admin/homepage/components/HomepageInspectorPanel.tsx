'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdminEntityCompleteness } from '@/features/admin/shared/components';
import { AdminEntityDrawer } from '@/features/admin/shared/components/AdminEntityDrawer';
import type { AdminEntityCompletenessReport } from '@/features/admin/shared/lib/entity-completeness';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';

type HomepageVersionLike = {
  id: string;
  versionNumber: number;
  status: string;
  publishedAt: string;
  createdByEmail?: string | null;
  rolledBackFromVersion?: string | number | null;
  changeSummary?: {
    changedSections?: string[];
  } | null;
};

function getStatusTone(status: string) {
  switch (status) {
    case 'ready':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'warning':
      return 'border-amber-200 bg-amber-50 text-amber-700';
    default:
      return 'border-rose-200 bg-rose-50 text-rose-700';
  }
}

function buildAuditHref() {
  const params = new URLSearchParams({ targetType: 'Homepage' });
  return `${adminRoutes.audit()}?${params.toString()}`;
}

export interface HomepageInspectorPanelProps {
  canReadAudit: boolean;
  draftCounts: {
    featuredTours: number;
    featuredReviews: number;
    visibleDestinations: number;
  };
  homepageCompleteness: AdminEntityCompletenessReport;
  onPreview: (state: 'live' | 'draft') => void;
  onRollback: (versionId: string) => void;
  previewUrls?: Partial<Record<'draft' | 'live', string>>;
  readiness: {
    status: string;
    blockers: string[];
    warnings: string[];
  };
  rollbackVersionId: string | null;
  versionHistory: HomepageVersionLike[];
}

export function HomepageInspectorPanel({
  canReadAudit,
  draftCounts,
  homepageCompleteness,
  onPreview,
  onRollback,
  previewUrls,
  readiness,
  rollbackVersionId,
  versionHistory,
}: HomepageInspectorPanelProps) {
  const [historyOpen, setHistoryOpen] = useState(false);
  const latestVersion = versionHistory[0] ?? null;
  const topIssues = useMemo(
    () => [...readiness.blockers.slice(0, 2), ...readiness.warnings.slice(0, 2)].slice(0, 3),
    [readiness.blockers, readiness.warnings]
  );

  return (
    <>
      <section className="rounded-xl border border-slate-200 bg-white px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Publish state</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Release guidance stays here so the editor remains content-first.
            </p>
          </div>
          <Badge className={getStatusTone(readiness.status)} variant="outline">
            {readiness.status}
          </Badge>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Blockers
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{readiness.blockers.length}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Warnings
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{readiness.warnings.length}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Score
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {homepageCompleteness.score}%
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Featured tours</span>
            <span className="font-medium text-slate-900">{draftCounts.featuredTours}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Featured reviews</span>
            <span className="font-medium text-slate-900">{draftCounts.featuredReviews}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Visible destinations</span>
            <span className="font-medium text-slate-900">{draftCounts.visibleDestinations}</span>
          </div>
        </div>

        {topIssues.length > 0 ? (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
              Review next
            </p>
            <ul className="space-y-2">
              {topIssues.map((issue) => (
                <li key={issue} className="text-sm leading-5 text-slate-600">
                  - {issue}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <AdminEntityCompleteness
        report={homepageCompleteness}
        title="Production readiness"
        description="Use the checklist before publishing live homepage merchandising."
      />

      <section className="rounded-xl border border-slate-200 bg-white px-4 py-4">
        <p className="text-sm font-semibold text-slate-900">Preview links</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Open the live or draft customer view without leaving the editor.
        </p>
        <div className="mt-4 grid gap-2">
          <Button variant="outline" onClick={() => onPreview('live')}>
            Open live preview
          </Button>
          <Button variant="outline" onClick={() => onPreview('draft')}>
            Open draft preview
          </Button>
          {(previewUrls?.live || previewUrls?.draft) && (
            <div className="pt-2 text-xs text-slate-500">
              {previewUrls?.live ? <p>Live preview available</p> : null}
              {previewUrls?.draft ? <p>Draft preview available</p> : null}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-4 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-slate-900">Publish history</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Review recent releases and roll back a version if needed.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setHistoryOpen(true)}>
            View history
          </Button>
        </div>

        {latestVersion ? (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900">v{latestVersion.versionNumber}</p>
                <p className="text-xs text-slate-500">
                  Published {new Date(latestVersion.publishedAt).toLocaleString()}
                </p>
              </div>
              <Badge variant="outline">{latestVersion.status}</Badge>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">No published homepage versions yet.</p>
        )}

        {canReadAudit ? (
          <Button variant="ghost" size="sm" className="mt-3 px-0" asChild>
            <Link href={buildAuditHref()}>Open audit console</Link>
          </Button>
        ) : null}
      </section>

      <AdminEntityDrawer
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        title="Homepage publish history"
        description="Recent publishes and rollback targets for the homepage."
      >
        <div className="flex flex-col gap-3">
          {versionHistory.length === 0 ? (
            <p className="text-sm text-slate-500">
              No published homepage versions yet. The first publish will start the version history.
            </p>
          ) : (
            versionHistory.map((version) => {
              const changedSections = Array.isArray(version.changeSummary?.changedSections)
                ? version.changeSummary.changedSections
                : [];

              return (
                <div
                  key={version.id}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">v{version.versionNumber}</Badge>
                        <Badge variant="outline">{version.status}</Badge>
                      </div>
                      <p className="text-sm font-medium text-slate-900">
                        {version.createdByEmail || 'Unknown admin'}
                      </p>
                      <p className="text-xs text-slate-500">
                        Published {new Date(version.publishedAt).toLocaleString()}
                      </p>
                      <p className="text-xs text-slate-500">
                        Changed sections:{' '}
                        {changedSections.length > 0
                          ? changedSections.join(', ')
                          : 'No summary available'}
                      </p>
                      {version.rolledBackFromVersion ? (
                        <p className="text-xs text-slate-500">
                          Rolled back from version {version.rolledBackFromVersion}
                        </p>
                      ) : null}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={rollbackVersionId === version.id}
                      onClick={() => onRollback(version.id)}
                    >
                      {rollbackVersionId === version.id ? 'Rolling back...' : 'Rollback'}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </AdminEntityDrawer>
    </>
  );
}
