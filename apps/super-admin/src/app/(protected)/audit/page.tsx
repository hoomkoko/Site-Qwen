import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { GovernanceFilterPresets } from '@/components/workspace/governance-filter-presets';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { buildDiffRows, formatDiffValue } from '@/lib/diff-view';
import { auditFeed, listSuperAdminAuditFeed } from '@/lib/super-admin-data';

type AuditSearchParams = {
  q?: string;
  surface?: string;
  actor?: string;
  diffOnly?: string;
};

function normalizeFilterValue(value: string | undefined) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<AuditSearchParams>;
}) {
  const params = await searchParams;
  const query = normalizeFilterValue(params.q);
  const surface = normalizeFilterValue(params.surface);
  const actor = normalizeFilterValue(params.actor);
  const diffOnly = params.diffOnly === '1';

  const events = await listSuperAdminAuditFeed().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return auditFeed;
    }

    throw error;
  });
  const filteredEvents = events.filter((item) => {
    if (
      query &&
      ![
        item.actor,
        item.action,
        item.target,
        item.surface,
        item.targetType ?? '',
        item.targetId ?? '',
        ...(item.changedFields ?? []),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query)
    ) {
      return false;
    }

    if (surface && item.surface.toLowerCase() !== surface) {
      return false;
    }

    if (actor && !item.actor.toLowerCase().includes(actor)) {
      return false;
    }

    if (diffOnly && item.before === undefined && item.after === undefined) {
      return false;
    }

    return true;
  });

  const uniqueSurfaces = [...new Set(events.map((item) => item.surface))].sort((a, b) =>
    a.localeCompare(b)
  );
  const entityCount = new Set(filteredEvents.map((item) => item.target)).size;
  const actorCount = new Set(filteredEvents.map((item) => item.actor)).size;
  const surfaceCount = new Set(filteredEvents.map((item) => item.surface)).size;

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Audit</span>
          <h1>Audit and activity trail</h1>
        </div>
        <p className="workspace-copy">
          Follow control-surface decisions across validation, publish, merchandising, and QA without
          dropping into the operator admin surface.
        </p>
      </section>

      <section className="filter-strip">
        <form action="/audit" className="catalog-search-form">
          <input
            type="text"
            name="q"
            defaultValue={params.q ?? ''}
            placeholder="Search audit trail"
          />
          <select name="surface" defaultValue={params.surface ?? ''}>
            <option value="">All surfaces</option>
            {uniqueSurfaces.map((surfaceOption) => (
              <option key={surfaceOption} value={surfaceOption}>
                {surfaceOption}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="actor"
            defaultValue={params.actor ?? ''}
            placeholder="Actor email/name"
          />
          <label className="studio-checkbox">
            <input type="checkbox" name="diffOnly" value="1" defaultChecked={diffOnly} />
            <span>Diff events only</span>
          </label>
          <button type="submit">Apply filters</button>
        </form>

        <div className="tour-studio-header-links">
          <Link href="/audit" className="control-secondary-link">
            Reset
          </Link>
        </div>
      </section>

      <GovernanceFilterPresets scope="audit" />

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Events</span>
          <strong>{filteredEvents.length}</strong>
          <small>Most recent audit records visible in super-admin.</small>
        </article>
        <article className="metric-tile">
          <span>Actors</span>
          <strong>{actorCount}</strong>
          <small>Distinct staff accounts in the current audit slice.</small>
        </article>
        <article className="metric-tile">
          <span>Entities</span>
          <strong>{entityCount}</strong>
          <small>Catalog or governance targets touched by recent actions.</small>
        </article>
        <article className="metric-tile">
          <span>Surfaces</span>
          <strong>{surfaceCount}</strong>
          <small>Control surfaces where activity originated.</small>
        </article>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Recent activity</span>
            <h2>Latest super-admin events</h2>
          </div>
        </div>

        <div className="stack-list">
          {filteredEvents.map((item) => {
            const diffRows = buildDiffRows(item.before, item.after, 16);

            return (
              <div key={item.id} className="stack-row">
                <div className="stack-row-copy" style={{ width: '100%' }}>
                  <strong>
                    {item.actor} {item.action}
                  </strong>
                  <span>{item.target}</span>
                  {item.targetType || item.targetId ? (
                    <small>
                      {item.targetType || 'Entity'}
                      {item.targetId ? ` - ${item.targetId}` : ''}
                    </small>
                  ) : null}
                  {item.changedFields?.length ? (
                    <small>Changed fields: {item.changedFields.slice(0, 6).join(', ')}</small>
                  ) : null}

                  {item.before !== undefined || item.after !== undefined ? (
                    <details
                      className="field-group"
                      style={{ marginTop: '0.55rem', background: 'rgba(255, 255, 255, 0.7)' }}
                    >
                      <summary>Before/after diff</summary>
                      <div className="stack-list" style={{ marginTop: '0.6rem' }}>
                        {diffRows.length ? (
                          diffRows.map((row) => (
                            <div key={`${item.id}-${row.field}`} className="stack-row">
                              <div className="stack-row-copy">
                                <strong>{row.field}</strong>
                                <small>Before: {formatDiffValue(row.before)}</small>
                                <small>After: {formatDiffValue(row.after)}</small>
                              </div>
                            </div>
                          ))
                        ) : (
                          <small>No field-level metadata changes were captured.</small>
                        )}
                      </div>
                    </details>
                  ) : null}
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone="audit">{item.surface}</StatusBadge>
                  <small>{item.timestamp}</small>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
