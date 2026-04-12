import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getRolesGovernanceData } from '@/lib/super-admin-control-data';

export default async function RolesPage() {
  const workspace = await getRolesGovernanceData().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Governance · Roles</span>
            <h1>Roles and permissions</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect role
            matrix posture and assignment history.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Governance · Roles</span>
          <h1>Roles and permissions</h1>
        </div>
        <p className="workspace-copy">
          Role matrix, capability posture, and latest assignments are visible in super-admin to keep
          governance decisions explicit.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total staff</span>
          <strong>{workspace.totalStaff}</strong>
          <small>Staff users with non-customer roles.</small>
        </article>
        <article className="metric-tile">
          <span>Assignable roles</span>
          <strong>{workspace.roles.length}</strong>
          <small>Roles defined in the capability matrix.</small>
        </article>
        <article className="metric-tile">
          <span>Roles with members</span>
          <strong>{workspace.assignedRoleCount}</strong>
          <small>Role buckets currently assigned to staff.</small>
        </article>
        <article className="metric-tile">
          <span>Admin access roles</span>
          <strong>{workspace.adminAccessRoleCount}</strong>
          <small>Roles that can access admin surfaces.</small>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Role matrix</span>
              <h2>Capabilities by role</h2>
            </div>
          </div>

          <div className="stack-list">
            {workspace.roles.map((role) => (
              <div key={role.role} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{role.label}</strong>
                  <span>{role.description}</span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={role.memberCount > 0 ? 'ready' : 'watch'}>
                    {role.memberCount} members
                  </StatusBadge>
                  <small>{role.capabilities.length} capabilities</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Recent assignments</span>
              <h2>Latest role changes</h2>
            </div>
          </div>

          <div className="stack-list">
            {workspace.recentAssignments.map((item) => (
              <div key={item.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{item.userEmail}</strong>
                  <span>
                    {item.roleChange.before} → {item.roleChange.after}
                  </span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone="audit">Role change</StatusBadge>
                  <small>{item.createdAtLabel}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="inspector-actions">
            <Link href="/governance/audit" className="control-secondary-link">
              Open audit
            </Link>
            <Link href="/settings" className="control-primary-link">
              Open settings
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
