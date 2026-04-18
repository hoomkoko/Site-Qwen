interface AuditEntry {
  id: string;
  actorEmail: string;
  action: string;
  targetEmail: string;
  detail: string;
  when: string;
}

interface AuditTabProps {
  entries: AuditEntry[];
}

export function AuditTab({ entries }: AuditTabProps) {
  return (
    <div id="ua-panel-audit" role="tabpanel" className="ua-tab-panel">
      <section className="ur-section">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Recent governance actions</h2>
          <p className="ur-section-desc">
            Role changes, suspensions, reactivations, and invite events are logged here.
          </p>
        </div>

        {entries.length === 0 ? (
          <div className="ur-empty">No audit entries recorded yet.</div>
        ) : (
          <table className="ur-audit-table">
            <thead>
              <tr>
                <th>Actor</th>
                <th>Action</th>
                <th>Target</th>
                <th>Detail</th>
                <th>When</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="ur-audit-actor">{entry.actorEmail}</td>
                  <td>
                    <span className="ur-audit-action">{entry.action}</span>
                  </td>
                  <td className="ur-audit-target">{entry.targetEmail}</td>
                  <td className="ur-audit-detail">{entry.detail}</td>
                  <td className="ur-audit-when">{entry.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
