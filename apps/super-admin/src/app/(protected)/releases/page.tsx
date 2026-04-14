import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  ErrorState,
  MetricBlock,
  SeverityBadge,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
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

const catalogReadinessLanes = [
  {
    title: 'Ready',
    tone: 'ready',
    copy: 'Validated records that can move into release decisions.',
    key: 'ready' as const,
  },
  {
    title: 'Review',
    tone: 'review',
    copy: 'Drafts with enough structure for focused operator review.',
    key: 'review' as const,
  },
  {
    title: 'Blocked',
    tone: 'blocked',
    copy: 'Records still carrying blocker-grade QA or lifecycle issues.',
    key: 'blocked' as const,
  },
];

const governanceReleaseLanes = [
  {
    key: 'pending' as const,
    title: 'Pending',
    description: 'Queued, in review, approved, or scheduled entities waiting for publish movement.',
    severity: 'warning' as const,
  },
  {
    key: 'applied' as const,
    title: 'Applied',
    description: 'Successfully published records with completed release transitions.',
    severity: 'info' as const,
  },
  {
    key: 'failed' as const,
    title: 'Failed',
    description: 'Release attempts blocked, rejected, or failed and requiring intervention.',
    severity: 'blocker' as const,
  },
  {
    key: 'rollback' as const,
    title: 'Rollback',
    description: 'Reverted entities tracked for post-release impact and governance follow-up.',
    severity: 'warning' as const,
  },
];

type GovernanceReleaseState = 'pending' | 'applied' | 'failed' | 'rollback';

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

type ReleaseIssue = {
  id: string;
  entityType: string;
  entityId: string;
  parentEntityId?: string | null;
  severity: 'blocker' | 'warning';
  section: string;
  message: string;
  status: 'open' | 'acknowledged' | 'resolved' | 'ignored';
};

type ReleasePageSearchParams = {
  q?: string;
  lane?: string;
  queue?: string;
  qa?: string;
  release?: string;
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

function normalizeReleaseState(value: string | undefined): 'all' | GovernanceReleaseState {
  return value === 'pending' || value === 'applied' || value === 'failed' || value === 'rollback'
    ? value
    : 'all';
}

function toGovernanceReleaseState(status: string): GovernanceReleaseState {
  const normalized = status.trim().toLowerCase();

  if (['rollback', 'rolled_back', 'rolledback', 'reverted'].includes(normalized)) {
    return 'rollback';
  }

  if (['failed', 'error', 'rejected', 'blocked', 'cancelled', 'canceled'].includes(normalized)) {
    return 'failed';
  }

  if (['published', 'applied'].includes(normalized)) {
    return 'applied';
  }

  return 'pending';
}

function releaseStatusToQueueState(status: string): 'ready' | 'review' | 'scheduled' {
  const normalized = status.trim().toLowerCase();

  if (normalized === 'scheduled') {
    return 'scheduled';
  }

  if (normalized === 'published' || normalized === 'approved') {
    return 'ready';
  }

  return 'review';
}

function toReleaseStatusTone(status: string) {
  const state = toGovernanceReleaseState(status);
  if (state === 'failed') return 'blocked';
  if (state === 'applied') return 'published';
  return 'watch';
}

function formatReleaseStatus(status: string) {
  return status
    .trim()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (value) => value.toUpperCase());
}

function formatDateTime(value: string | null | undefined) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return date.toLocaleString('en-GB');
}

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
  const releaseFilter = normalizeReleaseState(params.release);
  const [releaseData, liveQueue, qaIssues, persistedReleases, catalogVersions] = await Promise.all([
    getReleaseConsoleData().catch((error) => {
      if (error instanceof AdminGatewayError) {
        return error;
      }

      throw error;
    }),
    listSuperAdminReleaseQueue(25).catch((error) => {
      if (error instanceof AdminGatewayError) {
        return releaseQueue;
      }

      throw error;
    }),
    fetchAdminGateway<{
      issues: ReleaseIssue[];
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
    }>('/api/admin/catalog/qa-issues?limit=120').catch((error) => {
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
    }>('/api/admin/catalog/releases?limit=60').catch((error) => {
      if (error instanceof AdminGatewayError) {
        return { releases: [] };
      }

      throw error;
    }),
    fetchAdminGateway<{
      versions: CatalogVersionRow[];
    }>('/api/admin/catalog/versions?limit=240').catch((error) => {
      if (error instanceof AdminGatewayError) {
        return { versions: [] };
      }

      throw error;
    }),
  ]);

  if (releaseData instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Governance / Releases"
          title="Release governance"
          description="Release history, queue movement, and QA checks are unavailable right now."
        />
        <ErrorState title="Release console unavailable" description={releaseData.message} />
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

  const catalogLaneCollections = {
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

  const visibleCatalogLanes = catalogReadinessLanes.filter((lane) =>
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

    if (releaseFilter !== 'all' && toGovernanceReleaseState(release.status) !== releaseFilter) {
      return false;
    }

    return true;
  });

  const persistedReleaseRows = filteredPersistedReleases.map((release) => {
    const sourceVersion = release.sourceVersionId
      ? (versionById.get(release.sourceVersionId) ?? null)
      : null;
    const previousVersion = sourceVersion
      ? ((versionsByEntity.get(`${sourceVersion.entityType}:${sourceVersion.entityId}`) ?? []).find(
          (item) => item.versionNumber < sourceVersion.versionNumber
        ) ?? null)
      : null;
    const metadata = asRecord(release.metadata);
    const metadataBefore = metadata?.before;
    const metadataAfter = metadata?.after;
    const diffRowsFromVersions = sourceVersion
      ? buildDiffRows(previousVersion?.snapshot ?? null, sourceVersion.snapshot, 12)
      : [];
    const diffRowsFromMetadata =
      diffRowsFromVersions.length > 0 ? [] : buildDiffRows(metadataBefore, metadataAfter, 12);

    return {
      release,
      state: toGovernanceReleaseState(release.status),
      sourceVersion,
      previousVersion,
      diffRows: diffRowsFromVersions.length > 0 ? diffRowsFromVersions : diffRowsFromMetadata,
    };
  });

  const persistedByState: Record<GovernanceReleaseState, typeof persistedReleaseRows> = {
    pending: [],
    applied: [],
    failed: [],
    rollback: [],
  };

  for (const row of persistedReleaseRows) {
    persistedByState[row.state].push(row);
  }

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
    <div className="workspace-page cp-governance-page">
      <ControlPageHeader
        eyebrow="Governance / Releases"
        title="Release governance"
        description="Queue movement, approval records, QA workflow, and state transitions are tracked in one operational console."
        meta={`${persistedReleaseRows.length} release records in this filtered view`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Open tour workspace
            </Link>
            <Link href="/merchandising/homepage" className="control-secondary-link">
              Open homepage release lane
            </Link>
          </>
        }
      />

      <TableToolbar
        sticky
        leading={
          <form action="/releases" className="cp-governance-toolbar-form">
            <div className="cp-governance-filter-field cp-governance-filter-field-search">
              <label htmlFor="release-search">Search</label>
              <input
                id="release-search"
                type="text"
                name="q"
                defaultValue={params.q ?? ''}
                placeholder="Search entity, owner, status, or note"
              />
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="release-catalog-lane">Catalog lane</label>
              <select id="release-catalog-lane" name="lane" defaultValue={laneFilter}>
                <option value="all">All lanes</option>
                <option value="ready">Ready</option>
                <option value="review">Review</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="release-queue-state">Queue state</label>
              <select id="release-queue-state" name="queue" defaultValue={queueFilter}>
                <option value="all">All queue states</option>
                <option value="ready">Ready</option>
                <option value="review">Review</option>
                <option value="scheduled">Scheduled</option>
              </select>
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="release-governance-state">Release state</label>
              <select id="release-governance-state" name="release" defaultValue={releaseFilter}>
                <option value="all">All release states</option>
                <option value="pending">Pending</option>
                <option value="applied">Applied</option>
                <option value="failed">Failed</option>
                <option value="rollback">Rollback</option>
              </select>
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="release-qa-filter">QA posture</label>
              <select id="release-qa-filter" name="qa" defaultValue={qaFilter}>
                <option value="all">All QA states</option>
                <option value="with-blockers">With blockers</option>
                <option value="with-warnings">With warnings</option>
                <option value="clear">QA clear</option>
              </select>
            </div>
            <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
              Apply filters
            </button>
            <Link href="/releases" className="control-secondary-link">
              Reset
            </Link>
          </form>
        }
        trailing={
          <div className="cp-governance-toolbar-actions">
            <form action={batchApproveCatalogVersionsAction}>
              {reviewQueueVersionIds.map((id) => (
                <input key={id} type="hidden" name="versionId" value={id} />
              ))}
              <input
                type="hidden"
                name="changeNote"
                value="Batch-approved from release governance."
              />
              <button
                type="submit"
                className="control-secondary-link"
                disabled={!reviewQueueVersionIds.length}
              >
                Batch approve review queue
              </button>
            </form>
            <form action={processScheduledCatalogReleasesAction}>
              <input type="hidden" name="limit" value="25" />
              <button type="submit" className="control-secondary-link">
                Run due scheduled releases
              </button>
            </form>
          </div>
        }
      />

      <GovernanceFilterPresets scope="releases" />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Pending releases"
          value={persistedByState.pending.length}
          support="Queued, in review, approved, or scheduled"
          tone="warning"
        />
        <MetricBlock
          label="Applied releases"
          value={persistedByState.applied.length}
          support="Published release records"
          tone="success"
        />
        <MetricBlock
          label="Failed releases"
          value={persistedByState.failed.length}
          support="Need operator intervention"
          tone={persistedByState.failed.length > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Open QA blockers"
          value={qaIssues.counts.byStatus.open}
          support={`${qaIssues.counts.blockers} blocker findings in active flow`}
          tone={qaIssues.counts.blockers > 0 ? 'danger' : 'info'}
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Release state lanes"
          description="Pending, applied, failed, and rollback states are intentionally separated for faster governance scanning."
        />
        <div className="cp-governance-lane-grid">
          {governanceReleaseLanes.map((lane) => (
            <article key={lane.key} className="cp-governance-lane">
              <header>
                <div>
                  <h3>{lane.title}</h3>
                  <p>{lane.description}</p>
                </div>
                <SeverityBadge severity={lane.severity}>
                  {persistedByState[lane.key].length}
                </SeverityBadge>
              </header>
              <ul className="cp-governance-list">
                {persistedByState[lane.key].slice(0, 4).map((row) => (
                  <li key={row.release.id} className="cp-governance-list-item">
                    <div className="cp-governance-row-title">
                      <strong>
                        {row.release.entityType} {row.release.entityId}
                      </strong>
                      <span>{row.release.changeNote || 'No release note provided.'}</span>
                    </div>
                    <span className="cp-governance-meta">
                      {formatDateTime(row.release.scheduledFor || row.release.createdAt)}
                    </span>
                  </li>
                ))}
                {persistedByState[lane.key].length === 0 ? (
                  <li className="cp-governance-list-item cp-governance-list-item-empty">
                    No records in this state.
                  </li>
                ) : null}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`Catalog readiness lanes (${visibleCatalogLanes.reduce((sum, lane) => sum + catalogLaneCollections[lane.key].length, 0)})`}
          description="Catalog readiness posture is separated from release state to keep governance decisions explicit."
        />
        <div className="cp-governance-lane-grid" data-columns="3">
          {visibleCatalogLanes.map((lane) => (
            <article key={lane.key} className="cp-governance-lane">
              <header>
                <div>
                  <h3>{lane.title}</h3>
                  <p>{lane.copy}</p>
                </div>
                <StatusBadge tone={lane.tone}>
                  {catalogLaneCollections[lane.key].length}
                </StatusBadge>
              </header>
              <ul className="cp-governance-list">
                {catalogLaneCollections[lane.key].slice(0, 4).map((tour) => {
                  const qaSummary = qaByReleaseTarget.get(tour.id);
                  return (
                    <li key={tour.id} className="cp-governance-list-item">
                      <div className="cp-governance-row-title">
                        <strong>{tour.title}</strong>
                        <span>
                          {tour.city} - {tour.category} - {tour.optionsCount} options
                        </span>
                        {qaSummary ? (
                          <span>
                            {qaSummary.blockers} blocker(s), {qaSummary.warnings} warning(s)
                          </span>
                        ) : null}
                      </div>
                      <Link href={`/catalog/tours/${tour.id}`} className="panel-link">
                        Open
                      </Link>
                    </li>
                  );
                })}
                {catalogLaneCollections[lane.key].length === 0 ? (
                  <li className="cp-governance-list-item cp-governance-list-item-empty">
                    No records in this lane.
                  </li>
                ) : null}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`Live queue (${filteredLiveQueue.length})`}
          description="Operational queue feed from versions and release entities."
        />
        {filteredLiveQueue.length ? (
          <div className="data-table-wrapper">
            <table className="data-table cp-governance-table">
              <thead>
                <tr>
                  <th>Package</th>
                  <th>State</th>
                  <th>Owner and window</th>
                  <th>Action note</th>
                </tr>
              </thead>
              <tbody>
                {filteredLiveQueue.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{item.title}</strong>
                        <span>{item.entity}</span>
                      </div>
                    </td>
                    <td>
                      <StatusBadge tone={item.state}>{item.state}</StatusBadge>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{item.owner}</strong>
                        <span>{item.window}</span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-note">{item.note}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No queue records match current filters"
            description="Adjust queue, release, or QA filters to inspect the release pipeline."
          />
        )}
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`Release records (${persistedReleaseRows.length})`}
          description="Each release row captures actor, decision state, and optional field-level diff metadata."
        />
        {persistedReleaseRows.length ? (
          <div className="data-table-wrapper">
            <table className="data-table cp-governance-table">
              <thead>
                <tr>
                  <th>Entity</th>
                  <th>State</th>
                  <th>Status</th>
                  <th>Requested by</th>
                  <th>Approvals</th>
                  <th>Change and diff</th>
                </tr>
              </thead>
              <tbody>
                {persistedReleaseRows.map((row) => (
                  <tr key={row.release.id}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>
                          {row.release.entityType} {row.release.entityId}
                        </strong>
                        <span>Created {formatDateTime(row.release.createdAt)}</span>
                      </div>
                    </td>
                    <td>
                      <SeverityBadge
                        severity={
                          row.state === 'failed'
                            ? 'blocker'
                            : row.state === 'pending' || row.state === 'rollback'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {row.state}
                      </SeverityBadge>
                    </td>
                    <td>
                      <StatusBadge tone={toReleaseStatusTone(row.release.status)}>
                        {formatReleaseStatus(row.release.status)}
                      </StatusBadge>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{row.release.requestedByEmail || 'SeaLand staff'}</strong>
                        <span>
                          {row.release.scheduledFor
                            ? `Scheduled ${formatDateTime(row.release.scheduledFor)}`
                            : 'No scheduled publish time'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-note">
                        {row.release.approvals.length} events
                      </span>
                    </td>
                    <td>
                      <span className="cp-governance-note">
                        {row.release.changeNote || 'No change note provided.'}
                      </span>
                      {(row.sourceVersion || row.diffRows.length > 0) && (
                        <details className="cp-diff-details">
                          <summary>
                            Before/after diff
                            {row.sourceVersion
                              ? ` (v${row.previousVersion?.versionNumber ?? 0} -> v${row.sourceVersion.versionNumber})`
                              : ''}
                          </summary>
                          <ul className="cp-diff-list">
                            {row.diffRows.length ? (
                              row.diffRows.map((diff) => (
                                <li
                                  key={`${row.release.id}-${diff.field}`}
                                  className="cp-diff-item"
                                >
                                  <strong>{diff.field}</strong>
                                  <span>Before: {formatDiffValue(diff.before)}</span>
                                  <span>After: {formatDiffValue(diff.after)}</span>
                                </li>
                              ))
                            ) : (
                              <li className="cp-diff-item">No field-level metadata captured.</li>
                            )}
                          </ul>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No release entities found"
            description="Submit, approve, or schedule a release to seed this governance surface."
          />
        )}
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`QA workflow (${filteredQaIssues.length})`}
          description="Blocker and warning findings are editable inline without leaving the release console."
        />
        {filteredQaIssues.length ? (
          <div className="data-table-wrapper">
            <table className="data-table cp-governance-table">
              <thead>
                <tr>
                  <th>Issue</th>
                  <th>Entity</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Update</th>
                </tr>
              </thead>
              <tbody>
                {filteredQaIssues.map((issue) => (
                  <tr key={issue.id}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{issue.message}</strong>
                        <span>{issue.section}</span>
                      </div>
                    </td>
                    <td>
                      <span className="cp-governance-note">
                        {issue.entityType} {issue.entityId}
                      </span>
                    </td>
                    <td>
                      <SeverityBadge
                        severity={issue.severity === 'blocker' ? 'blocker' : 'warning'}
                      >
                        {issue.severity}
                      </SeverityBadge>
                    </td>
                    <td>
                      <StatusBadge tone={issue.status === 'resolved' ? 'ready' : 'watch'}>
                        {issue.status}
                      </StatusBadge>
                    </td>
                    <td>
                      <form
                        action={updateCatalogQaIssueAction}
                        className="cp-governance-inline-form"
                      >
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No QA findings in this filter slice"
            description="Current filters hide all QA findings or the QA feed is clear."
          />
        )}
      </section>
    </div>
  );
}
