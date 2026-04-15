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

// ─── Fixed roles ──────────────────────────────────────────────────────────────

const FIXED_ROLES = [
  {
    id: 'super_admin',
    label: 'Super Admin',
    description: 'Full access to all platform operations, settings, and governance.',
    access: 'Full access',
    tone: 'blocker' as const,
  },
  {
    id: 'catalog_manager',
    label: 'Catalog Manager',
    description: 'Create, edit, and publish tours, options, categories, and destinations.',
    access: 'Catalog + media',
    tone: 'warning' as const,
  },
  {
    id: 'media_manager',
    label: 'Media Manager',
    description: 'Upload, organize, and maintain all media assets in the library.',
    access: 'Media library',
    tone: 'info' as const,
  },
  {
    id: 'booking_operations',
    label: 'Booking Operations',
    description: 'View, manage, and resolve bookings. No catalog or settings access.',
    access: 'Bookings only',
    tone: 'info' as const,
  },
  {
    id: 'finance_reporting',
    label: 'Finance / Reporting',
    description: 'Read-only access to bookings, revenue data, and reports.',
    access: 'Read-only finance',
    tone: 'info' as const,
  },
  {
    id: 'support_content',
    label: 'Support / Content Assistant',
    description: 'View tours and bookings, edit content fields. No publish or settings access.',
    access: 'Limited content',
    tone: 'info' as const,
  },
] as const;

export const metadata = {
  title: 'Users & Roles — SeaLand Admin',
};

export default async function UsersRolesPage() {
  const workspace = await getRolesGovernanceData().catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Users & Roles"
          title="Users & Roles"
          description="User and role data is currently unavailable."
        />
        <ErrorState title="Data unavailable" description={workspace.message} />
      </div>
    );
  }

  return (
    <div className="workspace-page cp-governance-page">
      <ControlPageHeader
        eyebrow="Users & Roles"
        title="Users & Roles"
        description="Manage team access — invite users, assign roles, suspend accounts, and view audit history."
        meta={`${workspace.totalStaff} team members · ${workspace.roles.length} roles`}
        actions={
          <>
            <Link href="/governance/audit" className="control-secondary-link">
              Audit history
            </Link>
            <button type="button" className="control-primary-link" aria-label="Invite user">
              Invite user
            </button>
          </>
        }
      />

      {/* KPI strip */}
      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Team members"
          value={workspace.totalStaff}
          support="Active staff accounts"
          tone="info"
        />
        <MetricBlock
          label="Roles in use"
          value={workspace.assignedRoleCount}
          support="Roles with at least one member"
          tone="success"
        />
        <MetricBlock
          label="Admin-level access"
          value={workspace.adminAccessRoleCount}
          support="Roles with admin surface access"
          tone={workspace.adminAccessRoleCount > 3 ? 'warning' : 'default'}
        />
      </section>

      {/* Invite / Create user form */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title="Invite or create user"
          description="Add a team member and assign their role immediately."
        />
        <form className="studio-form-grid ur-invite-form" action="#" method="POST">
          <label className="field">
            <span>Full name</span>
            <input type="text" name="name" placeholder="e.g. Ayşe Kaya" autoComplete="name" />
          </label>
          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              name="email"
              placeholder="user@sealand.com"
              required
              autoComplete="email"
            />
          </label>
          <label className="field">
            <span>Role</span>
            <select name="role" required defaultValue="">
              <option value="" disabled>
                Select a role
              </option>
              {FIXED_ROLES.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.label}
                </option>
              ))}
            </select>
          </label>
          <div className="field-span-full inspector-actions">
            <button type="submit" className="control-secondary-link">
              Send invite
            </button>
            <button type="submit" className="control-ghost-button">
              Create without invite
            </button>
          </div>
        </form>
      </section>

      {/* Team members table */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title={`Team members (${workspace.totalStaff})`}
          description="All staff accounts with their current role and status."
          actions={
            <form method="GET" className="cp-table-search-form">
              <input
                type="search"
                name="query"
                placeholder="Search by name or email"
                aria-label="Search users"
              />
              <button type="submit" className="control-secondary-link">
                Search
              </button>
            </form>
          }
        />

        <div className="data-table-wrapper">
          <table className="data-table cp-governance-table" aria-label="Team members">
            <thead>
              <tr>
                <th>Name / Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last active</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {workspace.roles.flatMap((role) =>
                role.members.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div className="cp-governance-row-title">
                        <strong>{member.name ?? 'Unknown'}</strong>
                        <span>{member.email ?? 'No email'}</span>
                      </div>
                    </td>
                    <td>
                      <SeverityBadge
                        severity={role.role.toLowerCase().includes('admin') ? 'warning' : 'info'}
                      >
                        {role.label}
                      </SeverityBadge>
                    </td>
                    <td>
                      <SeverityBadge severity="info">Active</SeverityBadge>
                    </td>
                    <td>
                      <span className="cp-governance-meta">—</span>
                    </td>
                    <td>
                      <div className="ds-row-actions">
                        <button type="button" className="control-ghost-button">
                          Edit role
                        </button>
                        <button type="button" className="control-ghost-button">
                          Suspend
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
              {workspace.roles.every((r) => r.members.length === 0) && (
                <tr>
                  <td colSpan={5}>
                    <span className="cp-governance-empty">No team members found.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Fixed roles reference */}
      <section className="workspace-panel">
        <ControlSectionHeader
          title="Fixed roles"
          description="SeaLand uses fixed roles only — no custom role builder in V1."
        />
        <div className="ur-roles-grid">
          {FIXED_ROLES.map((role) => (
            <article key={role.id} className="ur-role-card">
              <div className="ur-role-head">
                <strong>{role.label}</strong>
                <SeverityBadge severity={role.tone}>{role.access}</SeverityBadge>
              </div>
              <p className="ur-role-desc">{role.description}</p>
              <div className="ur-role-count">
                {workspace.roles.find((r) => r.role.toLowerCase().includes(role.id.toLowerCase()))
                  ?.memberCount ?? 0}{' '}
                members
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Recent role assignments */}
      {workspace.recentAssignments.length > 0 && (
        <section className="workspace-panel">
          <ControlSectionHeader
            title="Recent role changes"
            description="Role transitions with before/after context."
            actions={
              <Link href="/governance/audit" className="panel-link">
                Full audit history
              </Link>
            }
          />
          <div className="data-table-wrapper">
            <table className="data-table cp-governance-table" aria-label="Recent role changes">
              <thead>
                <tr>
                  <th>User</th>
                  <th>From → To</th>
                  <th>Impact</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {workspace.recentAssignments.map((item) => {
                  const isElevation = item.roleChange.after.toLowerCase().includes('admin');
                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="cp-governance-note">{item.userEmail}</span>
                      </td>
                      <td>
                        <div className="cp-governance-row-title">
                          <strong>{item.roleChange.after}</strong>
                          <span>from {item.roleChange.before}</span>
                        </div>
                      </td>
                      <td>
                        <SeverityBadge severity={isElevation ? 'blocker' : 'info'}>
                          {isElevation ? 'Access elevated' : 'Role updated'}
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
        </section>
      )}
    </div>
  );
}
