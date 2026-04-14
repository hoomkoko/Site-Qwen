import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import {
  ControlPageHeader,
  ControlSectionHeader,
  EmptyState,
  MetricBlock,
  SeverityBadge,
  TableToolbar,
} from '@/components/workspace/control-plane-primitives';
import { GovernanceFilterPresets } from '@/components/workspace/governance-filter-presets';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { buildDiffRows, formatDiffValue } from '@/lib/diff-view';
import { auditFeed, listSuperAdminAuditFeed } from '@/lib/super-admin-data';

type AuditEvent = Awaited<ReturnType<typeof listSuperAdminAuditFeed>>[number];

type AuditSearchParams = {
  q?: string;
  surface?: string;
  actor?: string;
  severity?: string;
  mode?: string;
};

function normalizeFilterValue(value: string | undefined) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function normalizeSeverity(value: string | undefined): 'all' | 'blocker' | 'warning' | 'info' {
  return value === 'blocker' || value === 'warning' || value === 'info' ? value : 'all';
}

function normalizeMode(value: string | undefined): 'all' | 'diff' {
  return value === 'diff' ? 'diff' : 'all';
}

function inferAuditSeverity(event: AuditEvent): 'blocker' | 'warning' | 'info' {
  const haystack = `${event.action} ${event.target} ${event.surface}`.toLowerCase();

  if (
    ['block', 'failed', 'error', 'rollback', 'revert', 'delete', 'remove', 'rejected'].some(
      (keyword) => haystack.includes(keyword)
    )
  ) {
    return 'blocker';
  }

  if (
    ['review', 'pending', 'schedule', 'update', 'modify', 'change'].some((keyword) =>
      haystack.includes(keyword)
    )
  ) {
    return 'warning';
  }

  return 'info';
}

function formatDateTime(value: string | undefined) {
  if (!value) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return 'N/A';
  }

  return date.toLocaleString('en-GB');
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  const params = await searchParams;
  const query = normalizeFilterValue(params.q);
  const surfaceFilter = normalizeFilterValue(params.surface);
  const actorFilter = normalizeFilterValue(params.actor);
  const severityFilter = normalizeSeverity(params.severity);
  const modeFilter = normalizeMode(params.mode);

  const events = await listSuperAdminAuditFeed(80).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return auditFeed;
    }

    throw error;
  });

  const uniqueSurfaces = [...new Set(events.map((item) => item.surface))].sort((a, b) =>
    a.localeCompare(b)
  );
  const uniqueActors = [...new Set(events.map((item) => item.actor))].sort((a, b) =>
    a.localeCompare(b)
  );

  const filteredEvents = events.filter((event) => {
    if (
      query &&
      ![
        event.actor,
        event.action,
        event.target,
        event.surface,
        event.targetType ?? '',
        event.targetId ?? '',
        ...(event.changedFields ?? []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    ) {
      return false;
    }

    if (surfaceFilter && event.surface.toLowerCase() !== surfaceFilter) {
      return false;
    }

    if (actorFilter && event.actor.toLowerCase() !== actorFilter) {
      return false;
    }

    if (modeFilter === 'diff' && event.before === undefined && event.after === undefined) {
      return false;
    }

    if (severityFilter !== 'all' && inferAuditSeverity(event) !== severityFilter) {
      return false;
    }

    return true;
  });

  const severityCounts = filteredEvents.reduce(
    (accumulator, event) => {
      accumulator[inferAuditSeverity(event)] += 1;
      return accumulator;
    },
    { blocker: 0, warning: 0, info: 0 }
  );

  return (
    <div className="workspace-page cp-governance-page">
      <ControlPageHeader
        eyebrow="Governance / Audit"
        title="Audit timeline"
        description="Actor, action, target, time, and impact are compactly presented for governance review and incident follow-up."
        meta={`${filteredEvents.length} records in this filtered view`}
        actions={
          <Link href="/governance/releases" className="control-secondary-link">
            Open release governance
          </Link>
        }
      />

      <TableToolbar
        sticky
        leading={
          <form action="/audit" className="cp-governance-toolbar-form">
            <div className="cp-governance-filter-field cp-governance-filter-field-search">
              <label htmlFor="audit-search">Search</label>
              <input
                id="audit-search"
                type="text"
                name="q"
                defaultValue={params.q ?? ''}
                placeholder="Search actor, action, target, or changed field"
              />
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="audit-surface">Surface</label>
              <select id="audit-surface" name="surface" defaultValue={params.surface ?? ''}>
                <option value="">All surfaces</option>
                {uniqueSurfaces.map((surface) => (
                  <option key={surface} value={surface}>
                    {surface}
                  </option>
                ))}
              </select>
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="audit-actor">Actor</label>
              <select id="audit-actor" name="actor" defaultValue={params.actor ?? ''}>
                <option value="">All actors</option>
                {uniqueActors.map((actor) => (
                  <option key={actor} value={actor}>
                    {actor}
                  </option>
                ))}
              </select>
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="audit-severity">Impact</label>
              <select id="audit-severity" name="severity" defaultValue={severityFilter}>
                <option value="all">All impact levels</option>
                <option value="blocker">Blocker</option>
                <option value="warning">Warning</option>
                <option value="info">Info</option>
              </select>
            </div>
            <div className="cp-governance-filter-field">
              <label htmlFor="audit-mode">Event mode</label>
              <select id="audit-mode" name="mode" defaultValue={modeFilter}>
                <option value="all">All events</option>
                <option value="diff">Diff events only</option>
              </select>
            </div>
            <button type="submit" className="control-primary-link cp-toolbar-apply-btn">
              Apply filters
            </button>
            <Link href="/audit" className="control-secondary-link">
              Reset
            </Link>
          </form>
        }
      />

      <GovernanceFilterPresets scope="audit" />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Events"
          value={filteredEvents.length}
          support="Most recent records within this filter slice"
          tone="info"
        />
        <MetricBlock
          label="Blocker impact"
          value={severityCounts.blocker}
          support="High-risk actions requiring governance attention"
          tone={severityCounts.blocker > 0 ? 'danger' : 'default'}
        />
        <MetricBlock
          label="Warning impact"
          value={severityCounts.warning}
          support="Potentially risky but recoverable operations"
          tone={severityCounts.warning > 0 ? 'warning' : 'default'}
        />
        <MetricBlock
          label="Actors"
          value={new Set(filteredEvents.map((event) => event.actor)).size}
          support="Distinct operators represented in current view"
          tone="default"
        />
      </section>

      <section className="workspace-panel">
        <ControlSectionHeader
          title="Audit feed"
          description="Rows emphasize actor, action, target, timestamp, and impact. Diff snapshots stay contextual per row."
        />

        {filteredEvents.length ? (
          <div className="data-table-wrapper">
            <table className="data-table cp-governance-table">
              <thead>
                <tr>
                  <th>Actor and action</th>
                  <th>Target</th>
                  <th>Surface</th>
                  <th>Impact</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((event) => {
                  const severity = inferAuditSeverity(event);
                  const diffRows = buildDiffRows(event.before, event.after, 14);

                  return (
                    <tr key={event.id}>
                      <td>
                        <div className="cp-governance-row-title">
                          <strong>{event.actor}</strong>
                          <span>{event.action}</span>
                          {event.changedFields?.length ? (
                            <span>{event.changedFields.length} changed field(s)</span>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <div className="cp-governance-row-title">
                          <strong>{event.target}</strong>
                          <span>
                            {event.targetType || 'Entity'}
                            {event.targetId ? ` - ${event.targetId}` : ''}
                          </span>
                        </div>
                      </td>
                      <td>
                        <StatusBadge tone="audit">{event.surface}</StatusBadge>
                      </td>
                      <td>
                        <div className="cp-governance-impact">
                          <SeverityBadge severity={severity}>{severity}</SeverityBadge>
                          {event.before !== undefined || event.after !== undefined ? (
                            <span className="cp-governance-meta">Diff captured</span>
                          ) : (
                            <span className="cp-governance-meta">No diff metadata</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="cp-governance-row-title">
                          <strong>{event.timestamp}</strong>
                          <span>{formatDateTime(event.createdAt)}</span>
                        </div>
                        {(event.before !== undefined || event.after !== undefined) && (
                          <details className="cp-diff-details">
                            <summary>Before/after diff</summary>
                            <ul className="cp-diff-list">
                              {diffRows.length ? (
                                diffRows.map((row) => (
                                  <li key={`${event.id}-${row.field}`} className="cp-diff-item">
                                    <strong>{row.field}</strong>
                                    <span>Before: {formatDiffValue(row.before)}</span>
                                    <span>After: {formatDiffValue(row.after)}</span>
                                  </li>
                                ))
                              ) : (
                                <li className="cp-diff-item">
                                  No field-level metadata changes captured.
                                </li>
                              )}
                            </ul>
                          </details>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No audit records match current filters"
            description="Adjust filters or reset to inspect a wider governance timeline."
          />
        )}
      </section>
    </div>
  );
}
