'use client';

import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useActionState, useEffect, useRef, useState, useTransition } from 'react';

import type { StaffUserRecord } from '@/lib/super-admin-control-data';
import {
  updateUserRoleAction,
  suspendUserAction,
  reactivateUserAction,
  resendInviteAction,
  type StudioMutationState,
} from '@/app/(protected)/users-access/actions';
import { extractCreateStaffUserTempPassword } from '@/lib/super-admin-users-access-utils';
import { FormSubmitButton } from '@/components/forms/form-submit-button';

type CreateUserState = StudioMutationState & { tempPassword?: string };
type StaffUserProvisionMode = 'create' | 'invite';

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
    if (state.status === 'success') {
      onDone();
    }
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
      <a href="#recent-governance-actions" className="ur-action-btn">
        View audit history
      </a>
      {resendInviteState.status === 'error' && (
        <span className="ur-inline-error">{resendInviteState.message}</span>
      )}
      {suspendState.status === 'error' && (
        <span className="ur-inline-error">{suspendState.message}</span>
      )}
    </div>
  );
}

interface UserProvisionFormProps {
  idPrefix: string;
  mode: StaffUserProvisionMode;
  submitLabel: string;
  pendingLabel: string;
  onSuccess?: (tempPassword: string) => void;
}

function UserProvisionForm({
  idPrefix,
  mode,
  submitLabel,
  pendingLabel,
  onSuccess,
}: UserProvisionFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<CreateUserState>(IDLE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, startRefreshTransition] = useTransition();

  useEffect(() => {
    if (state.status === 'success' && state.tempPassword) {
      onSuccess?.(state.tempPassword);
    }
  }, [onSuccess, state.status, state.tempPassword]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setState(IDLE);

    const formData = new FormData(event.currentTarget);
    const payload = {
      mode,
      name: (formData.get('name') as string | null)?.trim() || null,
      email: (formData.get('email') as string | null)?.trim() || null,
      role: (formData.get('role') as string | null)?.trim() || null,
    };

    try {
      const response = await fetch('/api/users-access/staff-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => null)) as {
        message?: unknown;
        error?: unknown;
        tempPassword?: unknown;
      } | null;

      if (!response.ok) {
        const message =
          result && typeof result.error === 'string' && result.error.trim().length > 0
            ? result.error
            : 'Failed to create user. Please try again.';
        setState({ status: 'error', message });
        return;
      }

      const tempPassword = extractCreateStaffUserTempPassword(result);
      const message =
        result && typeof result.message === 'string' && result.message.trim().length > 0
          ? result.message
          : mode === 'invite'
            ? 'Staff invite created.'
            : 'Staff user created.';

      formRef.current?.reset();
      setState({
        status: 'success',
        message,
        tempPassword: tempPassword ?? undefined,
      });
      startRefreshTransition(() => {
        router.refresh();
      });
    } catch {
      setState({ status: 'error', message: 'Failed to create user. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isPending = isSubmitting || isRefreshing;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="ur-create-form">
      <div className="ur-create-form-fields">
        <div className="ur-field">
          <label className="ur-label" htmlFor={`${idPrefix}-name`}>
            Name
          </label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            type="text"
            className="ur-input"
            placeholder="Full name"
            autoComplete="off"
          />
        </div>
        <div className="ur-field">
          <label className="ur-label" htmlFor={`${idPrefix}-email`}>
            Email <span className="ur-required">*</span>
          </label>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            className="ur-input"
            placeholder="staff@sealandtrip.com"
            required
            autoComplete="off"
          />
        </div>
        <div className="ur-field ur-field--wide">
          <label className="ur-label" htmlFor={`${idPrefix}-role`}>
            Role <span className="ur-required">*</span>
          </label>
          <select id={`${idPrefix}-role`} name="role" className="ur-role-select" required>
            <option value="">Select role...</option>
            {ADMIN_ROLES.filter((r) => r.value !== 'SUPER_ADMIN').map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="ur-create-form-footer">
        <button type="submit" className="control-primary-link" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </button>
        {state.status === 'error' && <span className="ur-form-error">{state.message}</span>}
        {state.status === 'success' && <span className="ur-form-success">{state.message}</span>}
      </div>
    </form>
  );
}

export function CreateUserForm({ onSuccess }: { onSuccess?: (tempPassword: string) => void }) {
  return (
    <UserProvisionForm
      idPrefix="ua-create"
      mode="create"
      submitLabel="Create user"
      pendingLabel="Creating..."
      onSuccess={onSuccess}
    />
  );
}

export function InviteUserForm({ onSuccess }: { onSuccess?: (tempPassword: string) => void }) {
  return (
    <UserProvisionForm
      idPrefix="ua-invite"
      mode="invite"
      submitLabel="Send invite"
      pendingLabel="Inviting..."
      onSuccess={onSuccess}
    />
  );
}

interface UsersAccessTableProps {
  users: StaffUserRecord[];
  showSuspended?: boolean;
}

export function UsersAccessTable({ users, showSuspended = false }: UsersAccessTableProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'suspended'>('active');
  const [roleFilter, setRoleFilter] = useState('all');
  const [q, setQ] = useState('');

  const visible = users.filter((user) => {
    if (filter === 'active' && user.status !== 'active') return false;
    if (filter === 'suspended' && user.status !== 'suspended') return false;
    if (roleFilter !== 'all' && user.role !== roleFilter) return false;
    if (q) {
      const lq = q.toLowerCase();
      if (!user.name?.toLowerCase().includes(lq) && !user.email?.toLowerCase().includes(lq)) {
        return false;
      }
    }
    return true;
  });

  return (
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
          <caption className="sr-only">
            Users and roles table with status and governance actions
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
  );
}
