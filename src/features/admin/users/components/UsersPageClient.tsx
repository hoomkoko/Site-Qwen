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
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AdminErrorState } from '@/features/admin/shared/components/AdminErrorState';
import { AdminLoadingState } from '@/features/admin/shared/components/AdminLoadingState';
import { AdminDataTable } from '@/features/admin/shared/components/AdminDataTable';
import { useAdminSearchQuery } from '@/features/admin/shared/hooks/use-admin-search-query';
import { adminQueryKeys } from '@/features/admin/shared/query/admin-query-keys';
import { useAdminUsersQuery } from '@/features/admin/users/queries';
import { adminApi, type AdminUsersResponse } from '@/lib/api-client';

type AdminUser = AdminUsersResponse['users'][number];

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
    matchesSearch(`${user.name ?? ''}${user.email ?? ''}`, searchQuery)
  );

  const columns = useMemo<ColumnDef<AdminUser>[]>(
    () => [
      {
        header: 'Name / Email',
        accessorKey: 'name',
        cell: ({ row }) => (
          <div>
            <span className="font-semibold text-slate-800">{row.original.name}</span>
            <span className="block text-xs text-slate-400">{row.original.email}</span>
          </div>
        ),
      },
      {
        header: 'Role',
        accessorKey: 'role',
        cell: ({ row }) => {
          const role = row.original.role || 'CUSTOMER';

          return (
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                role === 'ADMIN' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {role.toUpperCase()}
            </span>
          );
        },
      },
      {
        id: 'changeRole',
        header: 'Change Role',
        cell: ({ row }) => (
          <select
            defaultValue={row.original.role || 'CUSTOMER'}
            disabled={updatingId === row.original.id}
            className="rounded border border-slate-200 px-2 py-1 text-xs"
            onChange={(event) => {
              void handleRoleChange(row.original.id, event.target.value);
            }}
          >
            <option value="CUSTOMER">Customer</option>
            <option value="GUIDE">Guide</option>
            <option value="ADMIN">Admin</option>
          </select>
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
          <span className="text-slate-600">{row.original._count?.bookings || 0} Bookings</span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        cell: () => (
          <span className="rounded bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
            Active
          </span>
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
    <section>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">User Management</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor registered accounts.</p>
        </div>
        <Button
          size="sm"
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
          <Download size={14} /> Download CSV
        </Button>
      </div>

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
