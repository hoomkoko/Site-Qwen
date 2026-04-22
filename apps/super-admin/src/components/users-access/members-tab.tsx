'use client';

import { useRef, useState } from 'react';
import { useActionState, useEffect } from 'react';

import type { StaffUserRecord } from '@/lib/super-admin-control-data';
import {
  updateUserRoleAction,
  suspendUserAction,
  reactivateUserAction,
  resendInviteAction,
  type StudioMutationState,
} from '@/app/(protected)/users-access/actions';
import { ConfirmSubmitButton, EmptyState } from '@/components/ui';
import { FormSubmitButton } from '@/components/forms/form-submit-button';
import { useToast } from '@/components/ui/toast';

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
  const toast = useToast();

  useEffect(() => {
    if (state.status === 'success') {
      toast.success(state.message || 'Role updated.');
      onDone();
    }
    if (state.status === 'error') {
      toast.error(state.message || 'Role update failed.');
    }
  }, [onDone, state.message, state.status, toast]);

  return (
    <form action={dispatch} className="ur-inline-role-form">
      <input type="hidden" name="userId" value={user.id} />
      <select
        name="role"
        defaultValue={user.role}
        className="ur-role-select"
        aria-label={`Role for ${user.email ?? user.name ?? 'selected user'}`}
      >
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
  const toast = useToast();
  const suspendedMessageRef = useRef<string | null>(null);
  const reactivateMessageRef = useRef<string | null>(null);
  const resendMessageRef = useRef<string | null>(null);

  useEffect(() => {
    if (suspendState.status === 'idle') return;
    const nextKey = `${suspendState.status}:${suspendState.message}`;
    if (suspendedMessageRef.current === nextKey) return;
    suspendedMessageRef.current = nextKey;
    if (suspendState.status === 'error') toast.error(suspendState.message || 'Suspend failed.');
    if (suspendState.status === 'success') toast.success(suspendState.message || 'User suspended.');
  }, [suspendState.message, suspendState.status, toast]);

  useEffect(() => {
    if (reactivateState.status === 'idle') return;
    const nextKey = `${reactivateState.status}:${reactivateState.message}`;
    if (reactivateMessageRef.current === nextKey) return;
    reactivateMessageRef.current = nextKey;
    if (reactivateState.status === 'error')
      toast.error(reactivateState.message || 'Reactivation failed.');
    if (reactivateState.status === 'success')
      toast.success(reactivateState.message || 'User reactivated.');
  }, [reactivateState.message, reactivateState.status, toast]);

  useEffect(() => {
    if (resendInviteState.status === 'idle') return;
    const nextKey = `${resendInviteState.status}:${resendInviteState.message}`;
    if (resendMessageRef.current === nextKey) return;
    resendMessageRef.current = nextKey;
    if (resendInviteState.status === 'error')
      toast.error(resendInviteState.message || 'Invite resend failed.');
    if (resendInviteState.status === 'success')
      toast.success(resendInviteState.message || 'Invite resent.');
  }, [resendInviteState.message, resendInviteState.status, toast]);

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
        <ConfirmSubmitButton
          className="ur-action-btn ur-action-btn--danger"
          pendingLabel="Suspending..."
          confirmTitle="Suspend user access"
          confirmDescription={`Suspend ${user.email ?? user.name ?? 'this user'}? They will lose admin access immediately.`}
          confirmLabel="Suspend access"
          cancelLabel="Keep active"
          typeToConfirm={user.email ?? user.name ?? user.id}
        >
          Suspend
        </ConfirmSubmitButton>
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
              aria-label="Filter users by role"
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
                aria-label="Filter users by status"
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
          <EmptyState
            title="No users match these filters"
            description="Adjust role/status filters or clear search to see the full access list."
            action={
              <button
                type="button"
                className="control-ghost-button"
                onClick={() => {
                  setFilter('active');
                  setRoleFilter('all');
                  setQ('');
                }}
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <table className="ur-table">
            <caption className="sr-only">
              Users and roles table with governance actions for role changes and suspensions
            </caption>
            <thead>
              <tr>
                <th scope="col" className="ur-col-name">
                  Name
                </th>
                <th scope="col" className="ur-col-email">
                  Email
                </th>
                <th scope="col" className="ur-col-role">
                  Role
                </th>
                <th scope="col" className="ur-col-status">
                  Status
                </th>
                <th scope="col" className="ur-col-joined">
                  Joined
                </th>
                <th scope="col" className="ur-col-actions">
                  Actions
                </th>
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
