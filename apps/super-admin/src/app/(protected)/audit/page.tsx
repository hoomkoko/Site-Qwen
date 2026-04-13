import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { buildDiffRows, formatDiffValue } from '@/lib/diff-view';
import { auditFeed, listSuperAdminAuditFeed } from '@/lib/super-admin-data';

export default async function AuditPage() {
  const events = await listSuperAdminAuditFeed().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return auditFeed;
    }

    throw error;
  });
  const entityCount = new Set(events.map((item) => item.target)).size;
  const actorCount = new Set(events.map((item) => item.actor)).size;
  const surfaceCount = new Set(events.map((item) => item.surface)).size;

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

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Events</span>
          <strong>{events.length}</strong>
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
          {events.map((item) => {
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
