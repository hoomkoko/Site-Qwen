'use client';

import { useState } from 'react';
import { useActionState, useEffect } from 'react';

import type { StaffUserRecord } from '@/lib/super-admin-control-data';
import {
  updateUserRoleAction,
  suspendUserAction,
  reactivateUserAction,
  resendInviteAction,
  type StudioMutationState,
} from '@/app/(protected)/users-access/actions';
import { FormSubmitButton } from '@/components/workspace/form-submit-button';

const ADMIN_ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
  { value: 'ADMIN', label: 'Super Admin (admin role)' },
  { value: 'EDITOR', label: 'Catalog Manager' },
  { value: 'OPERATIONS_MANAGER', label: 'Booking Operations' },
  { value: 'SUPPORT_AGENT', label: 'Support / Content Assistant' },
  { value: 'FINANCE_VIEWER', label: 'Finance / Reporting' },
  { value: 'CONTENT_MANAGER', label: 'Catalog Manager (content role)' },
];

const IDLE: StudioMutationState = { status: 'idle', message: '' };

function RoleBadge({ role, label }: { role: string; label: string }) {
  const tier =
    role === 'SUPER_ADMIN'
      ? 'super'
      : role === 'ADMIN'
        ? 'admin'
        : role === 'CUSTOMER'
          ? 'suspended'
          : 'staff';
  return <span className={`ur-role-badge ur-role-badge--${tier}`}>{label}</span>;
}

function InlineRoleEditor({ user, onDone }: { user: StaffUserRecord; onDone: () => void }) {
  const [state, dispatch] = useActionState(updateUserRoleAction, IDLE);

  useEffect(() => {
    if (state.status === 'success') onDone();
  }, [onDone, state.status]);

  return (
    <form action={dispatch} className="ur-inline-role-form">
      <input type="hidden" name="userId" value={user.id} />
      <select name="role" defaultValue={user.role} className="ur-role-select">
        {ADMIN_ROLES.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <FormSubmitButton className="control-primary-link ur-action-btn" pendingLabel="Saving...">
        Save
      </FormSubmitButton>
      <button type="button" className="control-ghost-button ur-action-btn" onClick={onDone}>
        Cancel
      </button>
      {state.status === 'error' && <span className="ur-inline-error">{state.message}</span>}
    </form>
  );
}

function UserRowActions({ user }: { user: StaffUserRecord }) {
  const [editing, setEditing] = useState(false);
  const [suspendState, dispatchSuspend] = useActionState(suspendUserAction, IDLE);
  const [reactivateState, dispatchReactivate] = useActionState(reactivateUserAction, IDLE);
  const [resendInviteState, dispatchResendInvite] = useActionState(resendInviteAction, IDLE);

  if (user.status === 'suspended') {
    return (
      <div className="ur-row-actions">
        <form action={dispatchReactivate}>
          <input type="hidden" name="userId" value={user.id} />
          <input type="hidden" name="previousRole" value={user.previousRole ?? 'EDITOR'} />
          <FormSubmitButton
            className="ur-action-btn ur-action-btn--reactivate"
            pendingLabel="Restoring..."
          >
            Reactivate
          </FormSubmitButton>
        </form>
        {reactivateState.status === 'error' && (
          <span className="ur-inline-error">{reactivateState.message}</span>
        )}
      </div>
    );
  }

  if (editing) {
    return <InlineRoleEditor user={user} onDone={() => setEditing(false)} />;
  }

  return (
    <div className="ur-row-actions">
      <button type="button" className="ur-action-btn" onClick={() => setEditing(true)}>
        Change role
      </button>
      <form action={dispatchResendInvite}>
        <input type="hidden" name="userId" value={user.id} />
        <FormSubmitButton className="ur-action-btn" pendingLabel="Resending...">
          Resend invite
        </FormSubmitButton>
      </form>
      <form action={dispatchSuspend}>
        <input type="hidden" name="userId" value={user.id} />
        <FormSubmitButton
          className="ur-action-btn ur-action-btn--danger"
          pendingLabel="Suspending..."
        >
          Suspend
        </FormSubmitButton>
      </form>
      {resendInviteState.status === 'error' && (
        <span className="ur-inline-error">{resendInviteState.message}</span>
      )}
      {suspendState.status === 'error' && (
        <span className="ur-inline-error">{suspendState.message}</span>
      )}
    </div>
  );
}

export interface MembersTabProps {
  users: StaffUserRecord[];
  showSuspended: boolean;
}

export function MembersTab({ users, showSuspended }: MembersTabProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'suspended'>('active');
  const [roleFilter, setRoleFilter] = useState('all');
  const [q, setQ] = useState('');

  const visible = users.filter((user) => {
    if (filter === 'active' && user.status !== 'active') return false;
    if (filter === 'suspended' && user.status !== 'suspended') return false;
    if (roleFilter !== 'all' && user.role !== roleFilter) return false;
    if (q) {
      const lq = q.toLowerCase();
      if (!user.name?.toLowerCase().includes(lq) && !user.email?.toLowerCase().includes(lq))
        return false;
    }
    return true;
  });

  return (
    <div id="ua-panel-members" role="tabpanel" className="ua-tab-panel">
      <div className="ur-table-shell">
        <div className="ur-table-toolbar">
          <input
            type="search"
            className="ur-search"
            placeholder="Search name or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="ur-filter-group">
            <select
              className="ur-role-select"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All roles</option>
              {ADMIN_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
            {showSuspended && (
              <select
                className="ur-role-select"
                value={filter}
                onChange={(e) => setFilter(e.target.value as typeof filter)}
              >
                <option value="all">All users</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            )}
          </div>
          <span className="ur-count">
            {visible.length} user{visible.length !== 1 ? 's' : ''}
          </span>
        </div>

        {visible.length === 0 ? (
          <div className="ur-empty">No users match the current filters.</div>
        ) : (
          <table className="ur-table">
            <thead>
              <tr>
                <th className="ur-col-name">Name</th>
                <th className="ur-col-email">Email</th>
                <th className="ur-col-role">Role</th>
                <th className="ur-col-status">Status</th>
                <th className="ur-col-joined">Joined</th>
                <th className="ur-col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((user) => (
                <tr
                  key={user.id}
                  className={`ur-row ${user.status === 'suspended' ? 'ur-row--suspended' : ''}`}
                >
                  <td className="ur-col-name">
                    <span className="ur-user-name">{user.name ?? '-'}</span>
                  </td>
                  <td className="ur-col-email">
                    <span className="ur-user-email">{user.email ?? '-'}</span>
                  </td>
                  <td className="ur-col-role">
                    <RoleBadge role={user.role} label={user.roleLabel} />
                  </td>
                  <td className="ur-col-status">
                    <span className={`ur-status-chip ur-status-chip--${user.status}`}>
                      {user.status === 'suspended' ? 'Suspended' : 'Active'}
                    </span>
                  </td>
                  <td className="ur-col-joined">{user.joinedLabel}</td>
                  <td className="ur-col-actions">
                    <UserRowActions user={user} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
