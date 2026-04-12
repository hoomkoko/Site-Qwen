import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { auditFeed, listSuperAdminAuditFeed } from '@/lib/super-admin-data';

export default async function AuditPage() {
  const events = await listSuperAdminAuditFeed().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return auditFeed;
    }

    throw error;
  });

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

      <section className="workspace-panel">
        <div className="panel-head">
          <div>
            <span className="panel-kicker">Recent activity</span>
            <h2>Latest super-admin events</h2>
          </div>
        </div>

        <div className="stack-list">
          {events.map((item) => (
            <div key={item.id} className="stack-row">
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
          ))}
        </div>
      </section>
    </div>
  );
}
