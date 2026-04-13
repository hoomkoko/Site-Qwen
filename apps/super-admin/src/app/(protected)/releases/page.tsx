import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { GovernanceFilterPresets } from '@/components/workspace/governance-filter-presets';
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
  requestedByEmail?: string | null;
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

function normalizeFilterValue(value: string | undefined) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function normalizeQueueState(value: string | undefined): 'all' | 'ready' | 'review' | 'scheduled' {
  return value === 'ready' || value === 'review' || value === 'scheduled' ? value : 'all';
}

function normalizeLaneState(value: string | undefined): 'all' | 'ready' | 'review' | 'blocked' {
  return value === 'ready' || value === 'review' || value === 'blocked' ? value : 'all';
}

function normalizeQaFilter(
  value: string | undefined
): 'all' | 'with-blockers' | 'with-warnings' | 'clear' {
  return value === 'with-blockers' || value === 'with-warnings' || value === 'clear'
    ? value
    : 'all';
}

function releaseStatusToQueueState(status: string): 'ready' | 'review' | 'scheduled' {
  if (status === 'scheduled') {
    return 'scheduled';
  }

  if (status === 'published' || status === 'approved') {
    return 'ready';
  }

  return 'review';
}

type ReleasePageSearchParams = {
  q?: string;
  lane?: string;
  queue?: string;
  qa?: string;
};

export default async function ReleasesPage({
  searchParams,
}: {
  searchParams: Promise<ReleasePageSearchParams>;
}) {
  const params = await searchParams;
  const query = normalizeFilterValue(params.q);
  const laneFilter = normalizeLaneState(params.lane);
  const queueFilter = normalizeQueueState(params.queue);
  const qaFilter = normalizeQaFilter(params.qa);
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

  const matchesQuery = (...values: Array<string | undefined | null>) =>
    !query ||
    values.some((value) => {
      if (!value) return false;
      return value.toLowerCase().includes(query);
    });

  const matchesQaFilterForTarget = (targetId: string) => {
    const summary = qaByReleaseTarget.get(targetId);
    const blockers = summary?.blockers ?? 0;
    const warnings = summary?.warnings ?? 0;

    if (qaFilter === 'with-blockers') {
      return blockers > 0;
    }

    if (qaFilter === 'with-warnings') {
      return warnings > 0;
    }

    if (qaFilter === 'clear') {
      return blockers === 0 && warnings === 0;
    }

    return true;
  };

  const laneCollections = {
    ready: releaseData.ready.filter(
      (tour) =>
        matchesQuery(tour.title, tour.city, tour.category, tour.nextAction) &&
        matchesQaFilterForTarget(tour.id)
    ),
    review: releaseData.review.filter(
      (tour) =>
        matchesQuery(tour.title, tour.city, tour.category, tour.nextAction) &&
        matchesQaFilterForTarget(tour.id)
    ),
    blocked: releaseData.blocked.filter(
      (tour) =>
        matchesQuery(tour.title, tour.city, tour.category, tour.nextAction) &&
        matchesQaFilterForTarget(tour.id)
    ),
  };

  const visibleLanes = releaseLanes.filter((lane) =>
    laneFilter === 'all' ? true : lane.key === laneFilter
  );

  const filteredLiveQueue = liveQueue.filter((item) => {
    if (!matchesQuery(item.title, item.entity, item.owner, item.note, item.window)) {
      return false;
    }

    if (queueFilter !== 'all' && item.state !== queueFilter) {
      return false;
    }

    return true;
  });

  const filteredPersistedReleases = persistedReleases.releases.filter((release) => {
    if (
      !matchesQuery(
        release.entityType,
        release.entityId,
        release.status,
        release.changeNote,
        release.requestedByEmail
      )
    ) {
      return false;
    }

    if (queueFilter !== 'all' && releaseStatusToQueueState(release.status) !== queueFilter) {
      return false;
    }

    return true;
  });

  const filteredQaIssues = qaIssues.issues.filter((issue) => {
    if (
      !matchesQuery(issue.entityType, issue.entityId, issue.section, issue.message, issue.status)
    ) {
      return false;
    }

    if (qaFilter === 'with-blockers') {
      return issue.severity === 'blocker';
    }

    if (qaFilter === 'with-warnings') {
      return issue.severity === 'warning';
    }

    if (qaFilter === 'clear') {
      return false;
    }

    return true;
  });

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
        <form action="/releases" className="catalog-search-form">
          <input type="text" name="q" defaultValue={params.q ?? ''} placeholder="Search releases" />
          <select name="lane" defaultValue={laneFilter}>
            <option value="all">All lanes</option>
            <option value="ready">Ready lane</option>
            <option value="review">Review lane</option>
            <option value="blocked">Blocked lane</option>
          </select>
          <select name="queue" defaultValue={queueFilter}>
            <option value="all">All queue states</option>
            <option value="ready">Ready</option>
            <option value="review">Review</option>
            <option value="scheduled">Scheduled</option>
          </select>
          <select name="qa" defaultValue={qaFilter}>
            <option value="all">All QA states</option>
            <option value="with-blockers">With blockers</option>
            <option value="with-warnings">With warnings</option>
            <option value="clear">QA clear</option>
          </select>
          <button type="submit">Apply filters</button>
          <Link href="/releases" className="control-secondary-link">
            Reset
          </Link>
        </form>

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

      <GovernanceFilterPresets scope="releases" />

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Ready now</span>
          <strong>{laneCollections.ready.length}</strong>
          <small>Catalog records already close to a publish decision</small>
        </article>
        <article className="metric-tile">
          <span>Needs review</span>
          <strong>{laneCollections.review.length}</strong>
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
        {visibleLanes.map((lane) => (
          <article key={lane.key} className="workspace-panel release-lane">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">{lane.title}</span>
                <h2>{lane.copy}</h2>
              </div>
              <StatusBadge tone={lane.tone}>{laneCollections[lane.key].length}</StatusBadge>
            </div>

            <div className="stack-list">
              {laneCollections[lane.key].map((tour) => {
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
            <h2>Packages waiting for movement ({filteredLiveQueue.length})</h2>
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
          {filteredLiveQueue.map((item) => (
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
            <h2>Release and approval entities ({filteredPersistedReleases.length})</h2>
          </div>
        </div>

        <div className="stack-list">
          {filteredPersistedReleases.length ? (
            filteredPersistedReleases.map((release) => {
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
            <h2>Persistent blocker and warning workflow ({filteredQaIssues.length})</h2>
          </div>
        </div>

        <div className="stack-list">
          {filteredQaIssues.length ? (
            filteredQaIssues.map((issue) => (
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
