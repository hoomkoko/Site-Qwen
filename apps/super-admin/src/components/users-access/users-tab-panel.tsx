'use client';

import type { UsersTab } from './users-tab-nav';
import { MembersTab, type MembersTabProps } from './members-tab';
import { InvitationsTab } from './invitations-tab';
import { RolesTab } from './roles-tab';
import { AuditTab } from './audit-tab';
import type { UsersAccessWorkspace } from '@/lib/super-admin-control-data';

interface UsersTabPanelProps {
  tab: UsersTab;
  workspace: UsersAccessWorkspace;
}

export function UsersTabPanel({ tab, workspace }: UsersTabPanelProps) {
  const hasSuspended = workspace.totalSuspended > 0;

  switch (tab) {
    case 'members':
      return <MembersTab users={workspace.users} showSuspended={hasSuspended} />;
    case 'invitations':
      return <InvitationsTab />;
    case 'roles':
      return <RolesTab rolesBreakdown={workspace.rolesBreakdown} />;
    case 'audit':
      return <AuditTab entries={workspace.recentAudit} />;
    default:
      return <MembersTab users={workspace.users} showSuspended={hasSuspended} />;
  }
}
