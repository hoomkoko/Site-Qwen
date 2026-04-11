'use client';

import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Mail, Phone, Calendar, Shield, Loader2 } from 'lucide-react';

import { adminApi, getCsrfToken } from '@/lib/api-client';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import {
  AdminPageHeader,
  AdminLoadingState,
  AdminErrorState,
} from '@/features/admin/shared/components';
import { adminRoutes } from '@/features/admin/shared/lib/admin-routes';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/Toast';
import { adminRoleValues } from '@/features/admin/shared/schemas/admin-role-schema';
import { getAdminRoleLabel } from '@/features/admin/shared/utils/permissions';

function roleBadge(role: string) {
  const tones: Record<string, string> = {
    SUPER_ADMIN: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    ADMIN: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
    EDITOR: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    OPERATIONS_MANAGER: 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200',
    SUPPORT_AGENT: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
    FINANCE_VIEWER: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    CONTENT_MANAGER: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200',
    CUSTOMER: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  };
  return (
    <Badge className={tones[role] ?? 'bg-slate-100 text-slate-700'}>
      {getAdminRoleLabel(role)}
    </Badge>
  );
}

export default function UsersDetailPageClient({ userId }: { userId: string }) {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: adminQueryKeys.users.detail(userId),
    queryFn: async () => {
      const res = await adminApi.users({ id: userId });
      return res.users.find((user) => user.id === userId) ?? null;
    },
    enabled: !!userId,
  });

  const updateRoleMutation = useMutation({
    mutationFn: async (newRole: string) => {
      const csrfToken = getCsrfToken();
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        },
        body: JSON.stringify({ role: newRole }),
        credentials: 'include',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error ?? 'Failed to update role');
      }

      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.users.all });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', 'detail', userId] });
      toast('User role updated', 'success');
    },
    onError: (err: Error) => {
      toast(err.message, 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader title="User Detail" description="Loading…" />
        <AdminLoadingState />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader title="User Detail" />
        <AdminErrorState message="Could not load this user. They may have been deleted." />
      </div>
    );
  }

  const user = data;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={user.name ?? user.email ?? 'User'}
        description={`Member since ${user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'unknown'}`}
        actions={
          <Button variant="outline" asChild>
            <Link href={adminRoutes.users()}>
              <ArrowLeft className="mr-1 size-4" />
              Back to users
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Profile</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="text-lg font-semibold">{user.name ?? 'No name set'}</div>
            {user.email && (
              <div className="text-muted-foreground flex items-center gap-2">
                <Mail className="size-3.5 shrink-0" />
                {user.email}
              </div>
            )}
            {user.phone && (
              <div className="text-muted-foreground flex items-center gap-2">
                <Phone className="size-3.5 shrink-0" />
                {user.phone}
              </div>
            )}
            {user.isGuest && (
              <Badge variant="outline" className="text-muted-foreground self-start">
                Guest account
              </Badge>
            )}
          </CardContent>
        </Card>

        {/* Role */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Role & Permissions</CardTitle>
            <CardDescription>
              Changing this affects what the user can access in the admin dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Shield className="text-muted-foreground size-4" />
              {roleBadge(user.role ?? 'CUSTOMER')}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="role-select" className="text-muted-foreground text-sm">
                Change role
              </label>
              <Select
                value={user.role ?? 'CUSTOMER'}
                onValueChange={(value) => updateRoleMutation.mutate(value)}
                disabled={updateRoleMutation.isPending}
              >
                <SelectTrigger id="role-select" className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {adminRoleValues.map((role) => (
                    <SelectItem key={role} value={role}>
                      {getAdminRoleLabel(role)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {updateRoleMutation.isPending && (
                <Loader2 className="text-muted-foreground size-4 animate-spin" />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Activity Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Activity</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <div className="text-muted-foreground flex items-center gap-2">
              <Calendar className="size-3.5 shrink-0" />
              {user._count?.bookings ?? 0} booking{user._count?.bookings !== 1 ? 's' : ''}
            </div>
            <div className="text-muted-foreground">
              {user._count?.reviews ?? 0} review{user._count?.reviews !== 1 ? 's' : ''}
            </div>
            {user.userLoyalty && (
              <div className="text-muted-foreground flex flex-col gap-1">
                <span>Loyalty tier: {user.userLoyalty.currentTier ?? 'N/A'}</span>
                <span>{user.userLoyalty.totalPoints ?? 0} points</span>
                <span>Total spent: {user.userLoyalty.totalSpent ?? 0}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
