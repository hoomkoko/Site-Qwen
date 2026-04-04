'use client';

import { Download } from 'lucide-react';
import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { adminApi, AdminUsersResponse } from '@/lib/api-client';
import { toast } from '@/components/Toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

type AdminUser = AdminUsersResponse['users'][number];

interface UsersScreenProps {
  users: AdminUser[];
  userPage: number;
  userTotal: number;
  setUserPage: (p: number) => void;
  searchQuery: string;
  onReload: () => void;
}

export default function UsersScreen({
  users,
  userPage,
  userTotal,
  setUserPage,
  searchQuery,
  onReload,
}: UsersScreenProps) {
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
            const rows = users.map((u) => [
              u.name || '',
              u.email || '',
              u.role || 'CUSTOMER',
              u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
              String(u._count?.bookings || 0),
            ]);
            exportCSV('users.csv', ['Name', 'Email', 'Role', 'Joined', 'Bookings'], rows);
          }}
        >
          <Download size={14} /> Download CSV
        </Button>
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50">
                  {['Name / Email', 'Role', 'Change Role', 'Joined', 'Bookings', 'Status'].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {users
                  .filter((u) => matchesSearch((u.name ?? '') + (u.email ?? ''), searchQuery))
                  .map((u) => {
                    const role = u.role || 'User';
                    return (
                      <tr key={u.id} className="border-b last:border-0 hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-slate-800">{u.name}</span>
                          <span className="block text-xs text-slate-400">{u.email}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded px-2 py-0.5 text-xs font-semibold ${role === 'ADMIN' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}
                          >
                            {role.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            defaultValue={role}
                            className="rounded border border-slate-200 px-2 py-1 text-xs"
                            onChange={async (e) => {
                              try {
                                await adminApi.updateUserRole(u.id, e.target.value);
                                onReload();
                              } catch {
                                toast('Failed to update role', 'error');
                              }
                            }}
                          >
                            <option value="CUSTOMER">Customer</option>
                            <option value="GUIDE">Guide</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {u._count?.bookings || 0} Bookings
                        </td>
                        <td className="px-4 py-3">
                          <span className="rounded bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                            Active
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                      No users yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={userPage}
            total={userTotal}
            perPage={20}
            onPageChange={setUserPage}
          />
        </CardContent>
      </Card>
    </section>
  );
}
