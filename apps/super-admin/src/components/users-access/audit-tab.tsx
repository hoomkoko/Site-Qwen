import Link from 'next/link';

import { EmptyState } from '@/components/ui';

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
          <EmptyState
            title="No audit history recorded yet"
            description="Governance events will appear here once role changes, invites, or suspensions happen."
            action={
              <Link
                href="/users-access?view=invite-create#invite-staff-user"
                className="control-secondary-link"
              >
                Invite first user
              </Link>
            }
          />
        ) : (
          <table className="ur-audit-table">
            <caption className="sr-only">
              Governance audit history table with actor, action, target, and timestamp
            </caption>
            <thead>
              <tr>
                <th scope="col">Actor</th>
                <th scope="col">Action</th>
                <th scope="col">Target</th>
                <th scope="col">Detail</th>
                <th scope="col">When</th>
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
