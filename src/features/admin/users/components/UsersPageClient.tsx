'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Download, RefreshCw, ShieldCheck, Star, Users } from 'lucide-react';

import { PaginationBar, exportCSV } from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminBulkActionsBar,
  AdminDataTable,
  AdminEntityDrawer,
  AdminErrorState,
  AdminFiltersBar,
  AdminLoadingState,
  AdminPageHeader,
  AdminStatsStrip,
} from '@/features/admin/shared/components';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAdminUsersQuery } from '@/features/admin/users/queries';
import { adminApi, type AdminUsersResponse } from '@/lib/api-client';

type AdminUser = AdminUsersResponse['users'][number];

const ROLE_OPTIONS = ['CUSTOMER', 'GUIDE', 'ADMIN'] as const;

function roleTone(role: string) {
  switch (role) {
    case 'ADMIN':
      return 'border-green-200 bg-green-50 text-green-700';
    case 'GUIDE':
      return 'border-sky-200 bg-sky-50 text-sky-700';
    default:
      return 'border-slate-200 bg-slate-100 text-slate-700';
  }
}

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleDateString() : 'N/A';
}

export default function UsersPageClient() {
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState('all');
  const [accountTypeFilter, setAccountTypeFilter] = useState<'all' | 'registered' | 'guest'>('all');
  const [engagementFilter, setEngagementFilter] = useState<
    'all' | 'with-bookings' | 'with-reviews' | 'active-customers'
  >('all');
  const [joinedFilter, setJoinedFilter] = useState<'all' | '30d' | '90d'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const usersQuery = useAdminUsersQuery({ limit: '20', page: String(page) });
  const isUsersDegraded = Boolean(usersQuery.data?.degraded);

  const refreshUsers = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.users.all });
  }, [queryClient]);

  const handleRoleChange = useCallback(
    async (userId: string, role: string) => {
      try {
        setUpdatingId(userId);
        await adminApi.updateUserRole(userId, role);
        toast('Role updated.', 'success');
        await refreshUsers();
      } catch {
        toast('Failed to update role.', 'error');
      } finally {
        setUpdatingId(null);
      }
    },
    [refreshUsers]
  );

  const users = useMemo(() => usersQuery.data?.users ?? [], [usersQuery.data?.users]);
  const filteredUsers = useMemo(() => {
    const now = Date.now();

    return users.filter((user) => {
      if (roleFilter !== 'all' && user.role !== roleFilter) {
        return false;
      }

      if (accountTypeFilter === 'guest' && !user.isGuest) {
        return false;
      }

      if (accountTypeFilter === 'registered' && user.isGuest) {
        return false;
      }

      if (engagementFilter === 'with-bookings' && (user._count?.bookings ?? 0) === 0) {
        return false;
      }

      if (engagementFilter === 'with-reviews' && (user._count?.reviews ?? 0) === 0) {
        return false;
      }

      if (
        engagementFilter === 'active-customers' &&
        (user._count?.bookings ?? 0) === 0 &&
        (user._count?.reviews ?? 0) === 0
      ) {
        return false;
      }

      const createdAt = user.createdAt ? new Date(user.createdAt).getTime() : 0;
      if (joinedFilter === '30d' && now - createdAt > 30 * 24 * 60 * 60 * 1000) {
        return false;
      }

      if (joinedFilter === '90d' && now - createdAt > 90 * 24 * 60 * 60 * 1000) {
        return false;
      }

      if (!searchQuery) {
        return true;
      }

      const loweredQuery = searchQuery.toLowerCase();
      return [user.name, user.email, user.phone]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(loweredQuery));
    });
  }, [accountTypeFilter, engagementFilter, joinedFilter, roleFilter, searchQuery, users]);

  const selectedUser = useMemo(
    () => filteredUsers.find((user) => user.id === selectedUserId) ?? null,
    [filteredUsers, selectedUserId]
  );

  const allSelectedOnPage =
    filteredUsers.length > 0 && filteredUsers.every((user) => selectedIds.includes(user.id));

  const columns = useMemo<ColumnDef<AdminUser>[]>(
    () => [
      {
        id: 'select',
        header: () => (
          <Checkbox
            checked={allSelectedOnPage}
            onCheckedChange={(value) => {
              setSelectedIds(value ? filteredUsers.map((user) => user.id) : []);
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(value) => {
              setSelectedIds((current) =>
                value
                  ? Array.from(new Set([...current, row.original.id]))
                  : current.filter((id) => id !== row.original.id)
              );
            }}
          />
        ),
      },
      {
        header: 'Name / Email',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div className="flex min-w-[16rem] flex-col gap-1">
            <span className="font-semibold text-slate-900">
              {row.original.name || 'Unnamed user'}
            </span>
            <span className="text-xs text-slate-500">{row.original.email || 'No email'}</span>
            <span className="text-xs text-slate-500">{row.original.phone || 'No phone'}</span>
          </div>
        ),
      },
      {
        header: 'Role',
        accessorKey: 'role',
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-2">
            <Badge className={roleTone(row.original.role || 'CUSTOMER')} variant="outline">
              {row.original.role || 'CUSTOMER'}
            </Badge>
            <Badge variant="outline">{row.original.isGuest ? 'Guest' : 'Registered'}</Badge>
          </div>
        ),
      },
      {
        header: 'Joined',
        accessorKey: 'createdAt',
        cell: ({ row }) => (
          <span className="text-slate-600">{formatDate(row.original.createdAt)}</span>
        ),
      },
      {
        header: 'Engagement',
        id: 'engagement',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 text-sm text-slate-600">
            <span>{row.original._count?.bookings ?? 0} bookings</span>
            <span>{row.original._count?.reviews ?? 0} reviews</span>
            {row.original.userLoyalty ? (
              <span>
                {row.original.userLoyalty.currentTier || 'BRONZE'} ·{' '}
                {row.original.userLoyalty.totalPoints ?? 0} pts
              </span>
            ) : (
              <span>No loyalty profile</span>
            )}
          </div>
        ),
      },
      {
        id: 'changeRole',
        header: 'Role action',
        cell: ({ row }) => (
          <Select
            value={row.original.role || 'CUSTOMER'}
            disabled={updatingId === row.original.id}
            onValueChange={(value) => {
              void handleRoleChange(row.original.id, value);
            }}
          >
            <SelectTrigger className="h-8 min-w-[8.5rem]">
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ROLE_OPTIONS.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role.charAt(0) + role.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Button size="sm" variant="outline" onClick={() => setSelectedUserId(row.original.id)}>
            Open
          </Button>
        ),
      },
    ],
    [allSelectedOnPage, filteredUsers, handleRoleChange, selectedIds, updatingId]
  );

  if (usersQuery.isPending) {
    return <AdminLoadingState label="Loading users..." />;
  }

  if (usersQuery.error) {
    return (
      <AdminErrorState
        title="Users unavailable"
        message="The user operations view could not be loaded."
        onRetry={() => {
          void refreshUsers();
        }}
      />
    );
  }

  return (
    <>
      <section className="flex flex-col gap-6">
        <AdminPageHeader
          title="User Operations"
          description="Monitor account health, role permissions, and customer engagement from a shared admin queue."
          meta={
            <>
              <Badge variant="secondary">
                {usersQuery.data?.pagination?.total ?? 0} total users
              </Badge>
              <Badge variant="outline">{filteredUsers.length} in current view</Badge>
            </>
          }
          actions={
            <Button
              variant="outline"
              onClick={() => {
                exportCSV(
                  'users.csv',
                  ['Name', 'Email', 'Phone', 'Role', 'Joined', 'Bookings', 'Reviews'],
                  filteredUsers.map((user) => [
                    user.name || '',
                    user.email || '',
                    user.phone || '',
                    user.role || 'CUSTOMER',
                    formatDate(user.createdAt),
                    String(user._count?.bookings ?? 0),
                    String(user._count?.reviews ?? 0),
                  ])
                );
              }}
            >
              <Download data-icon="inline-start" />
              Export CSV
            </Button>
          }
        />

        {isUsersDegraded ? (
          <Alert className="border-amber-200 bg-amber-50/80 text-amber-950">
            <AlertTriangle className="size-4 text-amber-600" />
            <AlertTitle>Live user data is temporarily unavailable</AlertTitle>
            <AlertDescription className="flex flex-col gap-3">
              <p>
                {usersQuery.data?.degradedMessage ||
                  'The user database could not be reached, so live account records are temporarily unavailable.'}
              </p>
              <div>
                <Button variant="outline" size="sm" onClick={() => void refreshUsers()}>
                  <RefreshCw data-icon="inline-start" />
                  Retry user data
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : null}

        <AdminStatsStrip
          items={[
            {
              label: 'Admins & guides',
              value: users.filter((user) => user.role !== 'CUSTOMER').length,
              icon: ShieldCheck,
              hint: 'Operational accounts with elevated permissions',
            },
            {
              label: 'Active customers',
              value: users.filter((user) => (user._count?.bookings ?? 0) > 0).length,
              icon: Users,
              hint: 'Registered users with at least one booking',
            },
            {
              label: 'Guest accounts',
              value: users.filter((user) => user.isGuest).length,
              icon: Star,
              hint: 'Guest checkout profiles that can be separated from registered users',
            },
          ]}
          className="xl:grid-cols-3 2xl:grid-cols-3"
        />

        <AdminFiltersBar>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[10rem]">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All roles</SelectItem>
                {ROLE_OPTIONS.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={accountTypeFilter}
            onValueChange={(value: 'all' | 'registered' | 'guest') => setAccountTypeFilter(value)}
          >
            <SelectTrigger className="w-[11rem]">
              <SelectValue placeholder="Account type" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All accounts</SelectItem>
                <SelectItem value="registered">Registered</SelectItem>
                <SelectItem value="guest">Guest</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={engagementFilter}
            onValueChange={(value: 'all' | 'with-bookings' | 'with-reviews' | 'active-customers') =>
              setEngagementFilter(value)
            }
          >
            <SelectTrigger className="w-[13rem]">
              <SelectValue placeholder="Engagement" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All users</SelectItem>
                <SelectItem value="with-bookings">With bookings</SelectItem>
                <SelectItem value="with-reviews">With reviews</SelectItem>
                <SelectItem value="active-customers">Active customers</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            value={joinedFilter}
            onValueChange={(value: 'all' | '30d' | '90d') => setJoinedFilter(value)}
          >
            <SelectTrigger className="w-[11rem]">
              <SelectValue placeholder="Joined" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All time</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </AdminFiltersBar>

        <AdminBulkActionsBar
          count={selectedIds.length}
          label={`${selectedIds.length} user${selectedIds.length === 1 ? '' : 's'} selected`}
          onClear={() => setSelectedIds([])}
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  exportCSV(
                    'selected-users.csv',
                    ['Name', 'Email', 'Role'],
                    filteredUsers
                      .filter((user) => selectedIds.includes(user.id))
                      .map((user) => [user.name || '', user.email || '', user.role || 'CUSTOMER'])
                  );
                }}
              >
                Export selected
              </Button>
            </>
          }
        />

        <Card>
          <CardContent className="p-0">
            <AdminDataTable
              columns={columns}
              data={filteredUsers}
              emptyMessage={
                isUsersDegraded
                  ? 'Live user data is unavailable right now. Retry when the database connection is restored.'
                  : 'No users match the current filters.'
              }
            />
            <PaginationBar
              page={page}
              total={usersQuery.data?.pagination?.total ?? 0}
              perPage={20}
              onPageChange={setPage}
            />
          </CardContent>
        </Card>
      </section>

      <AdminEntityDrawer
        open={Boolean(selectedUser)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedUserId(null);
          }
        }}
        title={selectedUser?.name || 'User detail'}
        description={selectedUser?.email || undefined}
        footer={
          selectedUser ? (
            <div className="flex w-full items-center justify-between gap-3">
              <Badge className={roleTone(selectedUser.role || 'CUSTOMER')} variant="outline">
                {selectedUser.role || 'CUSTOMER'}
              </Badge>
              <Select
                value={selectedUser.role || 'CUSTOMER'}
                disabled={updatingId === selectedUser.id}
                onValueChange={(value) => {
                  void handleRoleChange(selectedUser.id, value);
                }}
              >
                <SelectTrigger className="w-[10rem]">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {ROLE_OPTIONS.map((role) => (
                      <SelectItem key={role} value={role}>
                        {role}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          ) : null
        }
      >
        {selectedUser ? (
          <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Profile</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Name: {selectedUser.name || 'Unnamed user'}</span>
                  <span>Email: {selectedUser.email || 'No email'}</span>
                  <span>Phone: {selectedUser.phone || 'No phone on file'}</span>
                  <span>Joined: {formatDate(selectedUser.createdAt)}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Engagement summary</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Bookings: {selectedUser._count?.bookings ?? 0}</span>
                  <span>Reviews: {selectedUser._count?.reviews ?? 0}</span>
                  <span>Notifications: {selectedUser._count?.notifications ?? 0}</span>
                  <span>Referrals: {selectedUser._count?.referrals ?? 0}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Loyalty & referrals</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Tier: {selectedUser.userLoyalty?.currentTier || 'No tier yet'}</span>
                  <span>Points: {selectedUser.userLoyalty?.totalPoints ?? 0}</span>
                  <span>Total spent: {selectedUser.userLoyalty?.totalSpent ?? 0}</span>
                  <span>Referral code: {selectedUser.referralCode || 'No referral code'}</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">Gift cards & account type</h3>
                <div className="mt-3 flex flex-col gap-2 text-sm text-slate-600">
                  <span>Purchased gift cards: {selectedUser._count?.purchasedGiftCards ?? 0}</span>
                  <span>Redeemed gift cards: {selectedUser._count?.redeemedGiftCards ?? 0}</span>
                  <span>Account type: {selectedUser.isGuest ? 'Guest' : 'Registered user'}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild>
                <a href={`mailto:${selectedUser.email || ''}`}>Email user</a>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/admin/bookings">Open bookings</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/admin/reviews">Open reviews</Link>
              </Button>
            </div>
          </div>
        ) : null}
      </AdminEntityDrawer>
    </>
  );
}
