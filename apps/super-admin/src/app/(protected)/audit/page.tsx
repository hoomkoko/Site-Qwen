import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { collectDiffRows, formatDiffValue } from '@/lib/diff-format';
import { auditFeed, listSuperAdminAuditFeed } from '@/lib/super-admin-data';

type AuditFilters = {
  surface?: string;
  targetType?: string;
  actor?: string;
  hasDiff?: string;
  view?: string;
};

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function normalizeFilterValue(value?: string) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

function buildAuditHref(current: AuditFilters, updates: Partial<AuditFilters>) {
  const next: AuditFilters = {
    ...current,
    ...updates,
  };
  const params = new URLSearchParams();

  if (next.surface) params.set('surface', next.surface);
  if (next.targetType) params.set('targetType', next.targetType);
  if (next.actor) params.set('actor', next.actor);
  if (next.hasDiff) params.set('hasDiff', next.hasDiff);
  if (next.view) params.set('view', next.view);

  const query = params.toString();
  return query ? `/governance/audit?${query}` : '/governance/audit';
}

function applyQuickView(filters: AuditFilters) {
  const view = normalizeFilterValue(filters.view);

  if (view === 'release') {
    return {
      ...filters,
      surface: 'Catalog',
      targetType: 'Tour',
    };
  }

  if (view === 'media') {
    return {
      ...filters,
      surface: 'Media',
    };
  }

  if (view === 'homepage') {
    return {
      ...filters,
      targetType: 'Homepage',
    };
  }

  return filters;
}

function eventHasDiff(metadata: unknown) {
  const meta = asRecord(metadata);
  const before = asRecord(meta?.before);
  const after = asRecord(meta?.after);

  if (!before || !after) {
    return false;
  }

  return collectDiffRows(before, after, 4).length > 0;
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams?: Promise<AuditFilters>;
}) {
  const rawFilters = (await searchParams) ?? {};
  const filters = applyQuickView(rawFilters);
  const events = await listSuperAdminAuditFeed(80).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return auditFeed;
    }

    throw error;
  });
  const surfaceFilter = normalizeFilterValue(filters.surface);
  const targetTypeFilter = normalizeFilterValue(filters.targetType);
  const actorFilter = normalizeFilterValue(filters.actor).toLowerCase();
  const hasDiffFilter = normalizeFilterValue(filters.hasDiff) === '1';

  const filteredEvents = events.filter((item) => {
    if (surfaceFilter && item.surface !== surfaceFilter) {
      return false;
    }

    if (targetTypeFilter && (item.targetType ?? '') !== targetTypeFilter) {
      return false;
    }

    if (actorFilter && !item.actor.toLowerCase().includes(actorFilter)) {
      return false;
    }

    if (hasDiffFilter && !eventHasDiff(item.metadata)) {
      return false;
    }

    return true;
  });

  const surfaceOptions = [...new Set(events.map((event) => event.surface))].sort();
  const targetTypeOptions = [...new Set(events.map((event) => event.targetType).filter(Boolean))]
    .map((targetType) => String(targetType))
    .sort();

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Audit</span>
          <h1>Audit and activity trail</h1>
        </div>
        <p className="workspace-copy">
          Filter activity by surface, target type, and actor, then inspect nested before/after diffs
          for governance-sensitive changes.
        </p>
      </section>

      <section className="filter-strip">
        <form action="/governance/audit" className="catalog-search-form">
          <input type="text" name="actor" defaultValue={filters.actor ?? ''} placeholder="Actor" />
          <select name="surface" defaultValue={surfaceFilter}>
            <option value="">All surfaces</option>
            {surfaceOptions.map((surface) => (
              <option key={surface} value={surface}>
                {surface}
              </option>
            ))}
          </select>
          <select name="targetType" defaultValue={targetTypeFilter}>
            <option value="">All targets</option>
            {targetTypeOptions.map((targetType) => (
              <option key={targetType} value={targetType}>
                {targetType}
              </option>
            ))}
          </select>
          <label className="studio-checkbox">
            <input type="checkbox" name="hasDiff" value="1" defaultChecked={hasDiffFilter} />
            <span>Diff only</span>
          </label>
          {filters.view ? <input type="hidden" name="view" value={filters.view} /> : null}
          <button type="submit">Filter</button>
        </form>

        <div className="tour-studio-header-links">
          <Link
            href={buildAuditHref(filters, { view: 'release' })}
            className="control-secondary-link"
          >
            Release view
          </Link>
          <Link
            href={buildAuditHref(filters, { view: 'media' })}
            className="control-secondary-link"
          >
            Media view
          </Link>
          <Link
            href={buildAuditHref(filters, { view: 'homepage' })}
            className="control-secondary-link"
          >
            Homepage view
          </Link>
          <Link href="/governance/audit" className="control-primary-link">
            Reset
          </Link>
        </div>
      </section>

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Recent activity</span>
            <h2>Latest super-admin events</h2>
          </div>
          <StatusBadge tone="audit">{filteredEvents.length} events</StatusBadge>
        </div>

        <div className="stack-list">
          {filteredEvents.length ? (
            filteredEvents.map((item) => {
              const metadata = asRecord(item.metadata);
              const before = asRecord(metadata?.before);
              const after = asRecord(metadata?.after);
              const diffRows =
                before && after
                  ? collectDiffRows(before, after, 4)
                      .slice(0, 10)
                      .map((row) => ({
                        path: row.path,
                        before: formatDiffValue(row.before),
                        after: formatDiffValue(row.after),
                      }))
                  : [];

              return (
                <div key={item.id} className="stack-row">
                  <div style={{ display: 'grid', gap: '0.55rem', width: '100%' }}>
                    <div
                      style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}
                    >
                      <div className="stack-row-copy">
                        <strong>
                          {item.actor} {item.action}
                        </strong>
                        <span>{item.target}</span>
                      </div>
                      <div className="stack-row-meta">
                        <StatusBadge tone="audit">{item.surface}</StatusBadge>
                        <small>{item.timestamp}</small>
                      </div>
                    </div>

                    {diffRows.length ? (
                      <div style={{ display: 'grid', gap: '0.5rem' }}>
                        <div className="pill-row">
                          {diffRows.slice(0, 8).map((row) => (
                            <span key={row.path} className="filter-pill">
                              {row.path}
                            </span>
                          ))}
                        </div>
                        <div className="studio-fact-grid">
                          {diffRows.slice(0, 6).map((row) => (
                            <div key={row.path}>
                              <span>{row.path}</span>
                              <strong>{row.before}</strong>
                              <small>{row.after}</small>
                            </div>
                          ))}
                        </div>
                        {diffRows.length > 8 ? (
                          <small>+{diffRows.length - 8} additional nested path change(s)</small>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="stack-row">
              <div className="stack-row-copy">
                <strong>No matching audit events</strong>
                <span>Adjust filters to broaden the audit query.</span>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
