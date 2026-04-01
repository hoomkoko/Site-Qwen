'use client';

import { Download } from 'lucide-react';
import { PaginationBar, exportCSV, matchesSearch } from './AdminScreenUtils';
import { adminApi } from '@/lib/api-client';
import { toast } from '@/components/Toast';

/* eslint-disable @typescript-eslint/no-explicit-any */

interface UsersScreenProps {
  users: any[];
  userPage: number;
  userTotal: number;
  setUserPage: (p: number) => void;
  searchQuery: string;
  onReload: () => void;
}

export default function UsersScreen({ users, userPage, userTotal, setUserPage, searchQuery, onReload }: UsersScreenProps) {
  return (
    <section>
      <div className="screen-header row">
        <div><h1>User Management</h1><p>Monitor registered accounts.</p></div>
        <button className="btn btn-primary" onClick={() => {
          const rows = users.map((u: any) => [
            u.name || '', u.email || '', u.role || 'CUSTOMER',
            u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
            u._count?.bookings || 0
          ]);
          exportCSV('users.csv', ['Name', 'Email', 'Role', 'Joined', 'Bookings'], rows);
        }}>
          <Download size={16} /> Download CSV
        </button>
      </div>
      <div className="data-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name / Email</th><th>Role</th><th>Change Role</th><th>Joined</th><th>Bookings</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {users.filter((u: any) => matchesSearch(u.name + u.email, searchQuery)).map((u: any) => {
                const role = u.role || 'User';
                return (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong><br /><small style={{ color: '#64748b' }}>{u.email}</small></td>
                    <td>
                      <span className="badge-tag" style={{
                        background: role === 'ADMIN' ? '#f0fdf4' : '#f8fafc',
                        color: role === 'ADMIN' ? '#166534' : '#64748b'
                      }}>{role.toUpperCase()}</span>
                    </td>
                    <td>
                      <select
                        defaultValue={role}
                        onChange={async (e) => {
                          try { await adminApi.updateUserRole(u.id, e.target.value); onReload(); }
                          catch { toast('Failed to update role', 'error'); }
                        }}
                        style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.8rem' }}
                      >
                        <option value="CUSTOMER">Customer</option>
                        <option value="GUIDE">Guide</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </td>
                    <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</td>
                    <td>{u._count?.bookings || 0} Bookings</td>
                    <td><span className="status-badge confirmed">Active</span></td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center' }}>No users yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar page={userPage} total={userTotal} perPage={20} onPageChange={setUserPage} />
      </div>
    </section>
  );
}
