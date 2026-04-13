import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  batchApproveCatalogVersionsAction,
  processScheduledCatalogReleasesAction,
  updateCatalogQaIssueAction,
} from '@/app/(protected)/catalog/actions';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { buildDiffRows, formatDiffValue } from '@/lib/diff-view';
import { listSuperAdminReleaseQueue, releaseQueue } from '@/lib/super-admin-data';
import { getReleaseConsoleData } from '@/lib/super-admin-studio-data';

const releaseLanes = [
  {
    title: 'Ready now',
    tone: 'ready',
    copy: 'Validated records that can move into preview and publish windows.',
    key: 'ready' as const,
  },
  {
    title: 'Needs review',
    tone: 'review',
    copy: 'Drafts with enough structure to deserve focused product review.',
    key: 'review' as const,
  },
  {
    title: 'Blocked',
    tone: 'blocked',
    copy: 'Records that still have blocker-grade catalog or QA issues.',
    key: 'blocked' as const,
  },
];

type CatalogVersionRow = {
  id: string;
  entityType: string;
  entityId: string;
  versionNumber: number;
  snapshot: Record<string, unknown>;
};

type PersistedReleaseRow = {
  id: string;
  entityType: string;
  entityId: string;
  status: string;
  changeNote?: string | null;
  sourceVersionId?: string | null;
  scheduledFor?: string | null;
  metadata?: Record<string, unknown> | null;
  approvals: Array<{
    id: string;
    decision: string;
    actorEmail?: string | null;
    createdAt: string;
  }>;
  createdAt: string;
};

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export default async function ReleasesPage() {
  const [releaseData, liveQueue, qaIssues, persistedReleases, catalogVersions] = await Promise.all([
    getReleaseConsoleData().catch((error) => {
      if (error instanceof AdminGatewayError) {
        return error;
      }

      throw error;
    }),
    listSuperAdminReleaseQueue(12).catch((error) => {
      if (error instanceof AdminGatewayError) {
        return releaseQueue;
      }

      throw error;
    }),
    fetchAdminGateway<{
      issues: Array<{
        id: string;
        entityType: string;
        entityId: string;
        parentEntityId?: string | null;
        severity: 'blocker' | 'warning';
        section: string;
        message: string;
        status: 'open' | 'acknowledged' | 'resolved' | 'ignored';
      }>;
      counts: {
        total: number;
        blockers: number;
        warnings: number;
        byStatus: {
          open: number;
          acknowledged: number;
          resolved: number;
          ignored: number;
        };
      };
    }>('/api/admin/catalog/qa-issues?limit=80').catch((error) => {
      if (error instanceof AdminGatewayError) {
        return {
          issues: [],
          counts: {
            total: 0,
            blockers: 0,
            warnings: 0,
            byStatus: { open: 0, acknowledged: 0, resolved: 0, ignored: 0 },
          },
        };
      }

      throw error;
    }),
    fetchAdminGateway<{
      releases: PersistedReleaseRow[];
    }>('/api/admin/catalog/releases?limit=12').catch((error) => {
      if (error instanceof AdminGatewayError) {
        return { releases: [] };
      }

      throw error;
    }),
    fetchAdminGateway<{
      versions: CatalogVersionRow[];
    }>('/api/admin/catalog/versions?limit=180').catch((error) => {
      if (error instanceof AdminGatewayError) {
        return { versions: [] };
      }

      throw error;
    }),
  ]);

  if (releaseData instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Releases</span>
            <h1>Release management lane</h1>
          </div>
          <p className="workspace-copy">
            {releaseData.message} Bring the storefront gateway online, then refresh to build the
            live release console from catalog inventory.
          </p>
        </section>
      </div>
    );
  }

  const reviewQueueVersionIds = liveQueue
    .filter((item) => item.state === 'review' && !item.id.startsWith('release-'))
    .map((item) => item.id);
  const qaByReleaseTarget = new Map<
    string,
    {
      blockers: number;
      warnings: number;
      firstMessage: string | null;
    }
  >();
  const versionById = new Map(catalogVersions.versions.map((version) => [version.id, version]));
  const versionsByEntity = new Map<string, CatalogVersionRow[]>();

  for (const version of catalogVersions.versions) {
    const key = `${version.entityType}:${version.entityId}`;
    const existing = versionsByEntity.get(key) ?? [];
    existing.push(version);
    versionsByEntity.set(key, existing);
  }

  for (const versions of versionsByEntity.values()) {
    versions.sort((left, right) => right.versionNumber - left.versionNumber);
  }

  for (const issue of qaIssues.issues) {
    const key = issue.parentEntityId || issue.entityId;
    const existing = qaByReleaseTarget.get(key) ?? {
      blockers: 0,
      warnings: 0,
      firstMessage: null,
    };

    if (issue.severity === 'blocker') {
      existing.blockers += 1;
    } else {
      existing.warnings += 1;
    }

    if (!existing.firstMessage) {
      existing.firstMessage = issue.message;
    }

    qaByReleaseTarget.set(key, existing);
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Releases</span>
          <h1>Release management lane</h1>
        </div>
        <p className="workspace-copy">
          Keep publish windows deliberate. Validation, scheduling, approvals, and QA workflow state
          should converge here.
        </p>
      </section>

      <section className="filter-strip">
        <div className="tour-studio-header-links">
          <Link href="/merchandising/homepage" className="control-secondary-link">
            Open homepage control
          </Link>
          <Link href="/catalog/tours" className="control-primary-link">
            Open tour studios
          </Link>
        </div>

        <form action={processScheduledCatalogReleasesAction} className="catalog-search-form">
          <input type="hidden" name="limit" value="25" />
          <button type="submit">Run due scheduled releases</button>
        </form>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Ready now</span>
          <strong>{releaseData.ready.length}</strong>
          <small>Catalog records already close to a publish decision</small>
        </article>
        <article className="metric-tile">
          <span>Needs review</span>
          <strong>{releaseData.review.length}</strong>
          <small>Drafts that deserve product and content attention</small>
        </article>
        <article className="metric-tile">
          <span>QA blockers</span>
          <strong>{qaIssues.counts.blockers}</strong>
          <small>Structured blocker findings across tours and options</small>
        </article>
        <article className="metric-tile">
          <span>QA open issues</span>
          <strong>{qaIssues.counts.byStatus.open}</strong>
          <small>Persisted issues still open in the workflow</small>
        </article>
      </section>

      <section className="release-lane-grid">
        {releaseLanes.map((lane) => (
          <article key={lane.key} className="workspace-panel release-lane">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">{lane.title}</span>
                <h2>{lane.copy}</h2>
              </div>
              <StatusBadge tone={lane.tone}>{releaseData[lane.key].length}</StatusBadge>
            </div>

            <div className="stack-list">
              {releaseData[lane.key].map((tour) => {
                const qaSummary = qaByReleaseTarget.get(tour.id);

                return (
                  <div key={tour.id} className="stack-row">
                    <div className="stack-row-copy">
                      <strong>{tour.title}</strong>
                      <span>
                        {tour.city} - {tour.category} - {tour.optionsCount} options
                      </span>
                      {qaSummary ? (
                        <small>
                          {qaSummary.blockers} blocker(s), {qaSummary.warnings} warning(s)
                          {qaSummary.firstMessage ? ` - ${qaSummary.firstMessage}` : ''}
                        </small>
                      ) : null}
                    </div>
                    <div className="stack-row-meta">
                      <StatusBadge tone={tour.lifecycle}>{tour.lifecycle}</StatusBadge>
                      <small>{tour.nextAction}</small>
                      <Link href={`/catalog/tours/${tour.id}`} className="panel-link">
                        Open studio
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        ))}
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Queue</span>
            <h2>Packages waiting for movement</h2>
          </div>

          <form action={batchApproveCatalogVersionsAction}>
            {reviewQueueVersionIds.map((id) => (
              <input key={id} type="hidden" name="versionId" value={id} />
            ))}
            <input type="hidden" name="changeNote" value="Batch-approved from release lane." />
            <button
              type="submit"
              className="control-secondary-link"
              disabled={!reviewQueueVersionIds.length}
            >
              Batch approve review queue
            </button>
          </form>
        </div>

        <div className="stack-list">
          {liveQueue.map((item) => (
            <div key={item.id} className="stack-row">
              <div className="stack-row-copy">
                <strong>{item.title}</strong>
                <span>
                  {item.entity} - {item.owner} - {item.window}
                </span>
              </div>
              <div className="stack-row-meta">
                <StatusBadge tone={item.state}>{item.state}</StatusBadge>
                <small>{item.note}</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Persistent releases</span>
            <h2>Release and approval entities</h2>
          </div>
        </div>

        <div className="stack-list">
          {persistedReleases.releases.length ? (
            persistedReleases.releases.map((release) => {
              const sourceVersion = release.sourceVersionId
                ? (versionById.get(release.sourceVersionId) ?? null)
                : null;
              const previousVersion = sourceVersion
                ? ((
                    versionsByEntity.get(`${sourceVersion.entityType}:${sourceVersion.entityId}`) ??
                    []
                  ).find((item) => item.versionNumber < sourceVersion.versionNumber) ?? null)
                : null;
              const metadata = asRecord(release.metadata);
              const metadataBefore = metadata?.before;
              const metadataAfter = metadata?.after;
              const diffRowsFromVersions = sourceVersion
                ? buildDiffRows(previousVersion?.snapshot ?? null, sourceVersion.snapshot, 12)
                : [];
              const diffRowsFromMetadata =
                diffRowsFromVersions.length > 0
                  ? []
                  : buildDiffRows(metadataBefore, metadataAfter, 12);
              const diffRows =
                diffRowsFromVersions.length > 0 ? diffRowsFromVersions : diffRowsFromMetadata;

              return (
                <div key={release.id} className="stack-row">
                  <div className="stack-row-copy" style={{ width: '100%' }}>
                    <strong>
                      {release.entityType} {release.entityId}
                    </strong>
                    <span>
                      {release.status}
                      {release.scheduledFor
                        ? ` - ${new Date(release.scheduledFor).toLocaleString('en-GB')}`
                        : ''}
                    </span>
                    <small>
                      {release.changeNote || 'No change note'} - {release.approvals.length} approval
                      event(s)
                    </small>

                    {sourceVersion ||
                    metadataBefore !== undefined ||
                    metadataAfter !== undefined ? (
                      <details
                        className="field-group"
                        style={{ marginTop: '0.55rem', background: 'rgba(255, 255, 255, 0.7)' }}
                      >
                        <summary>
                          Before/after diff
                          {sourceVersion
                            ? ` (v${previousVersion?.versionNumber ?? 0} -> v${sourceVersion.versionNumber})`
                            : ''}
                        </summary>
                        <div className="stack-list" style={{ marginTop: '0.6rem' }}>
                          {diffRows.length ? (
                            diffRows.map((row) => (
                              <div key={`${release.id}-${row.field}`} className="stack-row">
                                <div className="stack-row-copy">
                                  <strong>{row.field}</strong>
                                  <small>Before: {formatDiffValue(row.before)}</small>
                                  <small>After: {formatDiffValue(row.after)}</small>
                                </div>
                              </div>
                            ))
                          ) : (
                            <small>
                              No field-level diff metadata was captured for this release.
                            </small>
                          )}
                        </div>
                      </details>
                    ) : null}
                  </div>
                  <div className="stack-row-meta">
                    <StatusBadge tone={release.status === 'published' ? 'published' : 'watch'}>
                      {release.status}
                    </StatusBadge>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>No release entities recorded yet</strong>
                <span>
                  Submit, approve, schedule, or publish a tour to seed release persistence.
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">QA issues</span>
            <h2>Persistent blocker and warning workflow</h2>
          </div>
        </div>

        <div className="stack-list">
          {qaIssues.issues.length ? (
            qaIssues.issues.map((issue) => (
              <div key={issue.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{issue.message}</strong>
                  <span>
                    {issue.entityType} {issue.entityId} - {issue.section} - {issue.status}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={issue.severity === 'blocker' ? 'blocked' : 'watch'}>
                    {issue.severity}
                  </StatusBadge>
                  <form action={updateCatalogQaIssueAction} className="inline-form">
                    <input type="hidden" name="issueId" value={issue.id} />
                    <select name="status" defaultValue={issue.status}>
                      <option value="open">open</option>
                      <option value="acknowledged">acknowledged</option>
                      <option value="resolved">resolved</option>
                      <option value="ignored">ignored</option>
                    </select>
                    <button type="submit" className="control-secondary-link">
                      Update
                    </button>
                  </form>
                </div>
              </div>
            ))
          ) : (
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>No QA issues reported</strong>
                <span>The persisted QA issue feed is currently clear.</span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
