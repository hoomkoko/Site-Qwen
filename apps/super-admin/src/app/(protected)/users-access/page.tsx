import { Suspense } from 'react';

import { getFixedRoleLabel, normalizeRole } from '@/components/shell/super-admin-route-inventory';
import {
  ControlMetricStrip,
  ControlPageHeader,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import {
  CreateUserForm,
  InviteUserForm,
  UsersAccessTable,
} from '@/components/workspace/users-access-table';
import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getUsersAccessWorkspace, type UsersAccessWorkspace } from '@/lib/super-admin-control-data';

export const metadata = {
  title: 'Users & Access - SeaLand OS',
};

function formatFallbackDate(value?: string | null) {
  if (!value) return 'Unknown';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Unknown' : date.toLocaleDateString('en-GB');
}

function getRoleLabel(role: string) {
  return role === 'CUSTOMER' ? 'Suspended' : getFixedRoleLabel(role);
}

async function loadUsersWorkspace(): Promise<UsersAccessWorkspace> {
  try {
    return await getUsersAccessWorkspace();
  } catch {
    const fallback = await fetchAdminGateway<{
      users?: Array<{
        id: string;
        name?: string | null;
        email?: string | null;
        role?: string | null;
        createdAt?: string | null;
      }>;
    }>('/api/admin/users?limit=200&page=1').catch(() => ({ users: [] }));

    const users = (fallback.users ?? [])
      .filter(
        (user): user is NonNullable<typeof fallback.users>[number] & { id: string; role: string } =>
          typeof user?.id === 'string' && user.id.trim().length > 0 && typeof user.role === 'string'
      )
      .map((user) => ({
        id: user.id,
        name: user.name ?? null,
        email: user.email ?? null,
        role: user.role,
        roleLabel: getRoleLabel(user.role),
        status: user.role === 'CUSTOMER' ? ('suspended' as const) : ('active' as const),
        joinedLabel: formatFallbackDate(user.createdAt),
        previousRole: null,
      }));

    const activeUsers = users.filter((user) => user.status === 'active');
    const roleCountMap = new Map<string, number>();
    for (const user of activeUsers) {
      const normalizedRole = normalizeRole(user.role);
      roleCountMap.set(normalizedRole, (roleCountMap.get(normalizedRole) ?? 0) + 1);
    }

    return {
      users,
      totalActive: activeUsers.length,
      totalSuspended: users.filter((user) => user.status === 'suspended').length,
      adminCount: activeUsers.filter((user) => normalizeRole(user.role) === 'super_admin').length,
      rolesBreakdown: [...roleCountMap.entries()].map(([role, count]) => ({
        role,
        label: getRoleLabel(role),
        count,
      })),
      recentAudit: [],
    };
  }
}

export default async function UsersAccessPage() {
  await requireSuperAdminSurfaceAccess('users');

  const workspace = await loadUsersWorkspace();
  const hasSuspended = workspace.totalSuspended > 0;

  return (
    <div className="ur-workspace">
      <ControlPageHeader
        eyebrow="Governance"
        title="Users & Access"
        description="Manage staff accounts, roles, and access. Suspend or reactivate users. Review recent governance actions."
      />

      <ControlMetricStrip>
        <MetricBlock label="Active staff" value={workspace.totalActive} />
        <MetricBlock
          label="Suspended"
          value={workspace.totalSuspended}
          tone={workspace.totalSuspended > 0 ? 'warning' : 'default'}
        />
        <MetricBlock label="Super Admin seats" value={workspace.adminCount} />
        {workspace.rolesBreakdown.map((rb) => (
          <MetricBlock key={rb.role} label={rb.label} value={rb.count} />
        ))}
      </ControlMetricStrip>

      <div className="workspace-grid">
        <section className="ur-section workspace-panel">
          <div className="ur-section-header">
            <h2 className="ur-section-title">Invite staff user</h2>
            <p className="ur-section-desc">
              Create the account and trigger invite delivery when the environment supports it. If
              invite delivery is unavailable, the temporary password is returned as a fallback.
            </p>
          </div>
          <InviteUserForm />
        </section>

        <section className="ur-section workspace-panel">
          <div className="ur-section-header">
            <h2 className="ur-section-title">Create staff user</h2>
            <p className="ur-section-desc">
              Provision an account directly and hand off the one-time temporary password for secure
              first login.
            </p>
          </div>
          <CreateUserForm />
        </section>
      </div>

      <section className="ur-section">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Staff users</h2>
        </div>
        <Suspense fallback={<div className="ur-loading">Loading users...</div>}>
          <UsersAccessTable users={workspace.users} showSuspended={hasSuspended} />
        </Suspense>
      </section>

      <section className="ur-section">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Role definitions</h2>
          <p className="ur-section-desc">
            SeaLand uses fixed internal roles. Custom role builders are not supported in V1.
          </p>
        </div>
        <div className="ur-roles-grid">
          {[
            {
              role: 'Super Admin',
              label: 'Super Admin',
              desc: 'Full access to all surfaces and mutations. Assign sparingly.',
            },
            {
              role: 'Catalog Manager',
              label: 'Catalog Manager',
              desc: 'Owns tours, homepage, taxonomy, preview quality, and related publishing workflows.',
            },
            {
              role: 'Media Manager',
              label: 'Media Manager',
              desc: 'Owns the media library, asset health, replacements, and embedded media supply.',
            },
            {
              role: 'Booking Operations',
              label: 'Booking Operations',
              desc: 'Runs booking triage, customer follow-up, and operational queue actions.',
            },
            {
              role: 'Finance / Reporting',
              label: 'Finance / Reporting',
              desc: 'Owns reporting access and revenue visibility across the operating system.',
            },
            {
              role: 'Support / Content Assistant',
              label: 'Support / Content Assistant',
              desc: 'Handles review moderation, support-linked queues, and content cleanup tasks.',
            },
          ].map((r) => (
            <div key={r.role} className="ur-role-card">
              <span className="ur-role-card-title">{r.label}</span>
              <p className="ur-role-card-desc">{r.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {workspace.recentAudit.length > 0 && (
        <section className="ur-section" id="recent-governance-actions">
          <div className="ur-section-header">
            <h2 className="ur-section-title">Recent governance actions</h2>
          </div>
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
              {workspace.recentAudit.map((entry) => (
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
        </section>
      )}
    </div>
  );
}
