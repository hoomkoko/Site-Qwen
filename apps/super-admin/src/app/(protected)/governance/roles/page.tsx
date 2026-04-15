import Link from 'next/link';

import {
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getRolesGovernanceData } from '@/lib/super-admin-control-data';

function summarizeCapabilities(capabilities: string[]) {
  if (!capabilities.length) {
    return 'No capabilities';
  }

  const visible = capabilities.slice(0, 4).join(', ');
  return capabilities.length > 4 ? `${visible} +${capabilities.length - 4} more` : visible;
}

function hasAdminSurfaceAccess(capabilities: string[]) {
  return capabilities.some((capability) => {
    const value = capability.toLowerCase();
    return (
      value.includes('admin') ||
      value.includes('governance') ||
      value.includes('super') ||
      value.includes('control')
    );
  });
}

function summarizeMembers(
  members: Array<{
    id: string;
    name?: string | null;
    email?: string | null;
  }>
) {
  if (!members.length) {
    return 'No members assigned';
  }

  const visible = members
    .slice(0, 3)
    .map((member) => member.email || member.name || member.id)
    .join(', ');

  return members.length > 3 ? `${visible} +${members.length - 3} more` : visible;
}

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
        <ControlPageHeader
          eyebrow="Governance / Roles"
          title="Roles and access"
          description="Role matrix posture and assignment history are unavailable right now."
        />
        <ErrorState title="Roles data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page cp-governance-page">
      <ControlPageHeader
        eyebrow="Governance / Roles"
        title="Roles and access"
        description="Role boundaries, member ownership, and latest assignment transitions are structured for fast governance review."
        meta={`${workspace.roles.length} roles defined across ${workspace.totalStaff} staff accounts`}
        actions={
          <>
            <Link href="/governance/audit" className="control-secondary-link">
              Open audit timeline
            </Link>
            <Link href="/settings" className="control-secondary-link">
              Open settings
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Total staff"
          value={workspace.totalStaff}
          support="Staff users with non-customer roles"
          tone="info"
        />
        <MetricBlock
          label="Defined roles"
          value={workspace.roles.length}
          support="Assignable roles in capability matrix"
          tone="default"
        />
        <MetricBlock
          label="Roles with members"
          value={workspace.assignedRoleCount}
          support="Role buckets currently assigned"
          tone="success"
        />
        <MetricBlock
          label="Admin-surface roles"
          value={workspace.adminAccessRoleCount}
          support="Roles that can enter admin control surfaces"
          tone={workspace.adminAccessRoleCount > 0 ? 'warning' : 'default'}
        />
      </section>

      <section className="workspace-panel roles-matrix-section">
        <ControlSectionHeader
          title="Role summary"
          description="Membership load, access boundary, and capability scope per role."
        />
        <div className="data-table-wrapper">
          <table className="data-table cp-governance-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Members</th>
                <th>Access tier</th>
                <th>Capabilities</th>
              </tr>
            </thead>
            <tbody>
              {workspace.roles.map((role) => {
                const adminSurfaceAccess = hasAdminSurfaceAccess(role.capabilities);

                return (
                  <tr key={role.role}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{role.label}</strong>
                        <span>{role.description}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{role.memberCount}</strong>
                        <span className="cp-governance-note">{summarizeMembers(role.members)}</span>
                      </div>
                    </td>
                    <td>
                      <SeverityBadge severity={adminSurfaceAccess ? 'warning' : 'info'}>
                        {adminSurfaceAccess ? 'Admin access' : 'Limited'}
                      </SeverityBadge>
                    </td>
                    <td>
                      <span className="cp-governance-note">
                        {summarizeCapabilities(role.capabilities)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {(() => {
        const allCapabilities = [
          ...new Set(workspace.roles.flatMap((role) => role.capabilities)),
        ].sort();

        if (allCapabilities.length === 0) return null;

        return (
          <section className="workspace-panel">
            <ControlSectionHeader
              title="Capability matrix"
              description="Cross-role capability coverage. Rows are capabilities, columns are roles."
            />
            <div className="data-table-wrapper cap-matrix-wrap">
              <table className="data-table cap-matrix-table">
                <thead>
                  <tr>
                    <th className="cap-matrix-th-cap">Capability</th>
                    {workspace.roles.map((role) => (
                      <th key={role.role} className="cap-matrix-th-role">
                        <span>{role.label}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allCapabilities.map((capability) => (
                    <tr key={capability} className="cap-matrix-row">
                      <td className="cap-matrix-td-cap">
                        <span>{capability.replaceAll('_', ' ')}</span>
                      </td>
                      {workspace.roles.map((role) => {
                        const has = role.capabilities.includes(capability);
                        return (
                          <td key={role.role} className="cap-matrix-td-check">
                            {has ? (
                              <span className="cap-check cap-check-yes" aria-label="Granted">
                                ✓
                              </span>
                            ) : (
                              <span className="cap-check cap-check-no" aria-label="Not granted">
                                —
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })()}

      <section className="workspace-panel">
        <ControlSectionHeader
          title={`Recent assignments (${workspace.recentAssignments.length})`}
          description="Role transitions are compactly displayed with before/after boundaries and timestamp context."
        />
        {workspace.recentAssignments.length ? (
          <div className="data-table-wrapper">
            <table className="data-table cp-governance-table">
              <thead>
                <tr>
                  <th>Actor</th>
                  <th>Role transition</th>
                  <th>Impact</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {workspace.recentAssignments.map((item) => {
                  const impact = item.roleChange.after.toLowerCase().includes('admin')
                    ? 'warning'
                    : 'info';

                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="cp-governance-note">{item.userEmail}</span>
                      </td>
                      <td>
                        <div className="cp-governance-row-title">
                          <strong>{item.roleChange.after}</strong>
                          <span>From {item.roleChange.before}</span>
                        </div>
                      </td>
                      <td>
                        <SeverityBadge severity={impact}>
                          {impact === 'warning' ? 'Access elevation' : 'Role update'}
                        </SeverityBadge>
                      </td>
                      <td>
                        <span className="cp-governance-meta">{item.createdAtLabel}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="cp-governance-empty">No recent role transitions found.</p>
        )}
      </section>
    </div>
  );
}
