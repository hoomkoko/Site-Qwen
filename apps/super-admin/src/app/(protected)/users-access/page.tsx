import { Suspense } from 'react';
import Link from 'next/link';

import { getFixedRoleLabel, normalizeRole } from '@/components/shell/super-admin-route-inventory';
import {
  ControlMetricStrip,
  ControlPageHeader,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import {
  UsersAccessProvisioningPanel,
  UsersTabNav,
  UsersTabPanel,
  type UsersTab,
} from '@/components/users-access';
import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { getUsersAccessWorkspace, type UsersAccessWorkspace } from '@/lib/super-admin-control-data';
import { normalizeUsersAccessGatewayUsers } from '@/lib/super-admin-users-access-utils';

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

    const users = normalizeUsersAccessGatewayUsers(fallback).map((user) => ({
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

const VALID_TABS = new Set<UsersTab>(['members', 'invitations', 'roles', 'audit']);
const VALID_VIEWS = new Set<UsersAccessView>(['governance', 'invite-create']);

type UsersAccessView = 'governance' | 'invite-create';

interface UsersAccessPageProps {
  searchParams: Promise<{ tab?: string; view?: string }>;
}

export default async function UsersAccessPage({ searchParams }: UsersAccessPageProps) {
  await requireSuperAdminSurfaceAccess('users');

  const params = await searchParams;
  const tab: UsersTab = VALID_TABS.has(params.tab as UsersTab)
    ? (params.tab as UsersTab)
    : 'members';
  const view: UsersAccessView = VALID_VIEWS.has(params.view as UsersAccessView)
    ? (params.view as UsersAccessView)
    : 'governance';

  const workspace = await loadUsersWorkspace();

  return (
    <div className="ur-workspace">
      <ControlPageHeader
        eyebrow="Governance"
        title="Users & Access"
        description="Manage staff accounts, roles, and access. Suspend or reactivate users. Review recent governance actions."
      />

      <nav className="ua-view-tabs" aria-label="Users & Access views">
        <Link
          href={`/users-access${tab === 'members' ? '' : `?tab=${tab}`}`}
          className="ua-view-tab"
          data-active={view === 'governance' ? 'true' : 'false'}
          aria-current={view === 'governance' ? 'page' : undefined}
        >
          Governance
        </Link>
        <Link
          href="/users-access?view=invite-create#invite-staff-user"
          className="ua-view-tab"
          data-active={view === 'invite-create' ? 'true' : 'false'}
          aria-current={view === 'invite-create' ? 'page' : undefined}
        >
          Invite & Create
        </Link>
      </nav>

      {view === 'governance' ? (
        <>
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

          <Suspense fallback={null}>
            <UsersTabNav />
          </Suspense>

          <UsersTabPanel tab={tab} workspace={workspace} />
        </>
      ) : (
        <UsersAccessProvisioningPanel />
      )}
    </div>
  );
}
