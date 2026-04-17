import { Suspense } from 'react';

import {
  ControlPageHeader,
  MetricBlock,
  ControlMetricStrip,
} from '@/components/workspace/control-plane-primitives';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getUsersAccessWorkspace } from '@/lib/super-admin-control-data';
import { CreateUserForm, UsersAccessTable } from '@/components/workspace/users-access-table';

export const metadata = {
  title: 'Users & Access — SeaLand OS',
};

export default async function UsersAccessPage() {
  await requireSuperAdminSurfaceAccess('users');

  const workspace = await getUsersAccessWorkspace();

  const hasSuspended = workspace.totalSuspended > 0;

  return (
    <div className="ur-workspace">
      <ControlPageHeader
        eyebrow="Governance"
        title="Users & Access"
        description="Manage staff accounts, roles, and access. Suspend or reactivate users. Review recent governance actions."
      />

      {/* KPI strip */}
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

      {/* Create user */}
      <section className="ur-section">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Create staff user</h2>
          <p className="ur-section-desc">
            A temporary password will be generated and shown once. The user must change it on first
            login.
          </p>
        </div>
        <CreateUserForm />
      </section>

      {/* Users table */}
      <section className="ur-section">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Staff users</h2>
        </div>
        <Suspense fallback={<div className="ur-loading">Loading users…</div>}>
          <UsersAccessTable users={workspace.users} showSuspended={hasSuspended} />
        </Suspense>
      </section>

      {/* Fixed roles reference */}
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

      {/* Recent audit */}
      {workspace.recentAudit.length > 0 && (
        <section className="ur-section">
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
