'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { type ColumnDef } from '@tanstack/react-table';
import { Download } from 'lucide-react';

import {
  PaginationBar,
  exportCSV,
  matchesSearch,
} from '@/components/admin/screens/AdminScreenUtils';
import { toast } from '@/components/Toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminDataTable } from '@/features/admin/shared/components/AdminDataTable';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { AdminPageHeader } from '@/features/admin/shared/components/AdminPageHeader';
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

export default function UsersPageClient() {
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const searchQuery = useAdminSearchQuery();
  const queryClient = useQueryClient();
  const usersQuery = useAdminUsersQuery(page);

  const refreshUsers = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: adminQueryKeys.users.all });
  }, [queryClient]);

  const handleRoleChange = useCallback(
    async (userId: string, role: string) => {
      try {
        setUpdatingId(userId);
        await adminApi.updateUserRole(userId, role);
        toast('Role updated', 'success');
        await refreshUsers();
      } catch {
        toast('Failed to update role', 'error');
      } finally {
        setUpdatingId(null);
      }
    },
    [refreshUsers]
  );

  const users = usersQuery.data?.users ?? [];
  const filteredUsers = users.filter((user) =>
    matchesSearch(`${user.name ?? ''} ${user.email ?? ''}`, searchQuery)
  );

  const columns = useMemo<ColumnDef<AdminUser>[]>(
    () => [
      {
        header: 'Name / Email',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-slate-900">
              {row.original.name || 'Unnamed user'}
            </span>
            <span className="text-xs text-slate-500">{row.original.email}</span>
          </div>
        ),
      },
      {
        header: 'Role',
        accessorKey: 'role',
        cell: ({ row }) => {
          const role = row.original.role || 'CUSTOMER';

          return (
            <Badge className={roleTone(role)} variant="outline">
              {role}
            </Badge>
          );
        },
      },
      {
        id: 'changeRole',
        header: 'Change role',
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
        header: 'Joined',
        accessorKey: 'createdAt',
        cell: ({ row }) => (
          <span className="text-slate-600">
            {row.original.createdAt ? new Date(row.original.createdAt).toLocaleDateString() : 'N/A'}
          </span>
        ),
      },
      {
        id: 'bookings',
        header: 'Bookings',
        cell: ({ row }) => (
          <span className="text-slate-600">{row.original._count?.bookings || 0} bookings</span>
        ),
      },
      {
        id: 'status',
        header: 'Account',
        cell: () => (
          <Badge className="border-green-200 bg-green-50 text-green-700" variant="outline">
            Active
          </Badge>
        ),
      },
    ],
    [handleRoleChange, updatingId]
  );

  if (usersQuery.isPending) {
    return <AdminLoadingState label="Loading users..." />;
  }

  if (usersQuery.error) {
    return (
      <AdminErrorState
        title="Users unavailable"
        message="The user management view could not be loaded."
        onRetry={() => {
          void refreshUsers();
        }}
      />
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader
        title="User Management"
        description="Monitor registered accounts, permissions, and booking activity from a shared admin surface."
        meta={
          <>
            <Badge variant="secondary">{usersQuery.data?.pagination?.total ?? 0} total users</Badge>
            <Badge variant="outline">{filteredUsers.length} in current view</Badge>
            {searchQuery ? <Badge variant="outline">Search: {searchQuery}</Badge> : null}
          </>
        }
        actions={
          <Button
            variant="outline"
            onClick={() => {
              const rows = users.map((user) => [
                user.name || '',
                user.email || '',
                user.role || 'CUSTOMER',
                user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '',
                String(user._count?.bookings || 0),
              ]);

              exportCSV('users.csv', ['Name', 'Email', 'Role', 'Joined', 'Bookings'], rows);
            }}
          >
            <Download data-icon="inline-start" />
            Download CSV
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          <AdminDataTable columns={columns} data={filteredUsers} emptyMessage="No users yet." />
          <PaginationBar
            page={page}
            total={usersQuery.data?.pagination?.total ?? 0}
            perPage={20}
            onPageChange={setPage}
          />
        </CardContent>
      </Card>
    </section>
  );
}
