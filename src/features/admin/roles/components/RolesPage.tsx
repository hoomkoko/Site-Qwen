'use client';

import Link from 'next/link';
import { History, KeyRound, ShieldCheck, Users } from 'lucide-react';

import {
  AdminErrorState,
  AdminLoadingState,
  AdminPageScaffold,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminRolesQuery } from '@/features/admin/roles/queries';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleString() : '-';
}

export default function RolesPage() {
  const rolesQuery = useAdminRolesQuery();

  if (rolesQuery.isPending) {
    return <AdminLoadingState label="Loading roles and permissions..." />;
  }

  if (rolesQuery.error || !rolesQuery.data) {
    return (
      <AdminErrorState
        title="Roles overview unavailable"
        message="The latest role matrix and assignment history could not be loaded right now."
        onRetry={() => {
          void rolesQuery.refetch();
        }}
      />
    );
  }

  const {
    roles,
    totalStaff = 0,
    adminAccessRoleCount = 0,
    assignedRoleCount = 0,
  } = rolesQuery.data;
  const recentAssignments = rolesQuery.data.recentAssignments ?? [];

  return (
    <AdminPageScaffold
      eyebrow="Governance"
      title="Roles & Permissions"
      description="Review the admin access matrix, see how each role maps to capabilities, and jump straight into account operations when staffing needs to change."
      actions={
        <Button asChild>
          <Link href={adminRoutes.users()}>Manage users</Link>
        </Button>
      }
      meta={
        <>
          <Badge variant="secondary">{roles.length} defined roles</Badge>
          <Badge variant="outline">{recentAssignments.length} recent changes</Badge>
        </>
      }
    >
      <AdminStatsStrip
        items={[
          {
            label: 'Staff accounts',
            value: totalStaff,
            icon: Users,
            hint: 'Non-customer accounts currently assigned in the workspace',
          },
          {
            label: 'Admin-access roles',
            value: adminAccessRoleCount,
            icon: ShieldCheck,
            hint: 'Roles that can access the admin surface',
          },
          {
            label: 'Roles in use',
            value: assignedRoleCount,
            icon: KeyRound,
            hint: 'Defined roles with at least one current assignment',
          },
          {
            label: 'Recent role changes',
            value: recentAssignments.length,
            icon: History,
            hint: 'Latest assignment changes captured in the audit trail',
          },
        ]}
        className="xl:grid-cols-2 2xl:grid-cols-4"
      />

      <div className="grid gap-4 xl:grid-cols-2">
        {roles.map((role) => (
          <Card key={role.role} className="admin-panel-card overflow-hidden">
            <CardHeader className="gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle>{role.label}</CardTitle>
                  <CardDescription className="mt-1">{role.description}</CardDescription>
                </div>
                <Badge variant={role.memberCount > 0 ? 'secondary' : 'outline'}>
                  {role.memberCount} member{role.memberCount === 1 ? '' : 's'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Capabilities
                </p>
                <div className="flex flex-wrap gap-2">
                  {role.capabilities.length > 0 ? (
                    role.capabilities.map((capability) => (
                      <Badge key={capability} variant="outline">
                        {capability}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="outline">No admin access</Badge>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Current members
                  </p>
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`${adminRoutes.users()}?role=${role.role}`}>
                      Open filtered list
                    </Link>
                  </Button>
                </div>

                {role.members.length > 0 ? (
                  <div className="grid gap-2">
                    {role.members.slice(0, 5).map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {member.name || member.email || 'Unnamed user'}
                          </p>
                          <p className="truncate text-xs text-slate-500">{member.email || '-'}</p>
                        </div>
                        <Badge variant="outline">{formatDate(member.createdAt)}</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No current assignments for this role.</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="admin-panel-card">
        <CardHeader>
          <CardTitle>Recent Permission Changes</CardTitle>
          <CardDescription>
            The latest user role updates recorded in the audit trail.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Changed At</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Target User</TableHead>
                <TableHead>Role Change</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentAssignments.length > 0 ? (
                recentAssignments.map((entry) => {
                  const metadata = entry.metadata ?? {};
                  const beforeRole =
                    typeof metadata.oldRole === 'string' ? metadata.oldRole : 'Unknown';
                  const afterRole =
                    typeof metadata.newRole === 'string' ? metadata.newRole : 'Unknown';

                  return (
                    <TableRow key={entry.id}>
                      <TableCell className="text-sm text-slate-600">
                        {formatDate(entry.createdAt)}
                      </TableCell>
                      <TableCell>{entry.userEmail || entry.userName || '-'}</TableCell>
                      <TableCell className="font-medium">{entry.targetId || '-'}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{beforeRole}</Badge>
                          <span className="text-xs text-slate-500">to</span>
                          <Badge variant="secondary">{afterRole}</Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-sm text-slate-500">
                    No role changes have been recorded yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AdminPageScaffold>
  );
}
