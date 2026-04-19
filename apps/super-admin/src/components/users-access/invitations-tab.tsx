'use client';

import type { FormEvent } from 'react';
import { useId, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { extractCreateStaffUserTempPassword } from '@/lib/super-admin-users-access-utils';
import { useToast } from '@/components/workspace/toast';

const ADMIN_ROLES = [
  { value: 'ADMIN', label: 'Super Admin (admin role)' },
  { value: 'EDITOR', label: 'Catalog Manager' },
  { value: 'OPERATIONS_MANAGER', label: 'Booking Operations' },
  { value: 'SUPPORT_AGENT', label: 'Support / Content Assistant' },
  { value: 'FINANCE_VIEWER', label: 'Finance / Reporting' },
  { value: 'CONTENT_MANAGER', label: 'Catalog Manager (content role)' },
];

const ROLE_EXPLAINERS = [
  {
    role: 'Super Admin',
    detail: 'Full workspace access, governance controls, and user administration.',
  },
  {
    role: 'Catalog Manager',
    detail: 'Owns tours, homepage merchandising, taxonomy, and storefront content quality.',
  },
  {
    role: 'Booking Operations',
    detail: 'Works the bookings queue, confirmations, cancellations, and fulfilment follow-up.',
  },
  {
    role: 'Support / Content Assistant',
    detail:
      'Moderates reviews, handles support-oriented flags, and keeps content operations moving.',
  },
  {
    role: 'Finance / Reporting',
    detail: 'Views reporting, export flows, and finance-facing booking states.',
  },
] as const;

type FormState = { status: 'idle' | 'success' | 'error'; message: string; tempPassword?: string };
const IDLE: FormState = { status: 'idle', message: '' };

type ProvisionMode = 'create' | 'invite';

interface UsersAccessProvisioningPanelProps {
  inviteSectionId?: string;
}

function ProvisionForm({
  idPrefix,
  mode,
  submitLabel,
  pendingLabel,
}: {
  idPrefix: string;
  mode: ProvisionMode;
  submitLabel: string;
  pendingLabel: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState>(IDLE);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [, startRefreshTransition] = useTransition();
  const toast = useToast();
  const summaryId = useId();
  const roleHelpId = `${idPrefix}-role-help`;
  const errorDescribedBy = state.status === 'error' ? summaryId : undefined;
  const roleDescribedBy = state.status === 'error' ? `${roleHelpId} ${summaryId}` : roleHelpId;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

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
        headers: { 'Content-Type': 'application/json', accept: 'application/json' },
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
        toast.error(message);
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
      setState({ status: 'success', message, tempPassword: tempPassword ?? undefined });
      toast.success(message);
      startRefreshTransition(() => router.refresh());
    } catch {
      const message = 'Failed to create user. Please try again.';
      setState({ status: 'error', message });
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  const isPending = isSubmitting;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="ur-create-form">
      {state.status === 'error' ? (
        <p id={summaryId} className="form-alert form-alert-error" role="alert">
          {state.message}
        </p>
      ) : null}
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
            Email (required)
          </label>
          <input
            id={`${idPrefix}-email`}
            name="email"
            type="email"
            className="ur-input"
            placeholder="staff@sealandtrip.com"
            required
            autoComplete="off"
            aria-required="true"
            aria-invalid={state.status === 'error'}
            aria-describedby={errorDescribedBy}
          />
        </div>
        <div className="ur-field ur-field--wide">
          <label className="ur-label" htmlFor={`${idPrefix}-role`}>
            Role (required)
          </label>
          <select
            id={`${idPrefix}-role`}
            name="role"
            className="ur-role-select"
            required
            aria-required="true"
            aria-invalid={state.status === 'error'}
            aria-describedby={roleDescribedBy}
          >
            <option value="">Select role...</option>
            {ADMIN_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <p id={roleHelpId} className="ur-role-help">
            Pick the narrowest role that matches the operator&apos;s day-to-day job. Super Admin is
            reserved for workspace owners and governance leads.
          </p>
        </div>
      </div>
      <div className="ur-create-form-footer">
        <button type="submit" className="control-primary-link" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </button>
        {state.status === 'error' && <span className="ur-form-error">{state.message}</span>}
        {state.status === 'success' && (
          <span className="ur-form-success">
            {state.message}
            {state.tempPassword && (
              <span className="ur-temp-password">
                Temporary password: <code>{state.tempPassword}</code>
              </span>
            )}
          </span>
        )}
      </div>
    </form>
  );
}

export function UsersAccessProvisioningPanel({
  inviteSectionId = 'invite-staff-user',
}: UsersAccessProvisioningPanelProps) {
  return (
    <div className="workspace-grid">
      <section id={inviteSectionId} className="ur-section workspace-panel">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Invite staff user</h2>
          <p className="ur-section-desc">
            Create the account and trigger invite delivery when the environment supports it. If
            invite delivery is unavailable, the temporary password is returned as a fallback.
          </p>
        </div>
        <ProvisionForm
          idPrefix="ua-invite"
          mode="invite"
          submitLabel="Send invite"
          pendingLabel="Inviting..."
        />
        <div className="ur-role-explainer-list" aria-label="Role guide">
          {ROLE_EXPLAINERS.map((item) => (
            <article key={item.role} className="ur-role-explainer">
              <strong>{item.role}</strong>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="ur-section workspace-panel">
        <div className="ur-section-header">
          <h2 className="ur-section-title">Create staff user</h2>
          <p className="ur-section-desc">
            Provision an account directly and hand off the one-time temporary password for secure
            first login.
          </p>
        </div>
        <ProvisionForm
          idPrefix="ua-create"
          mode="create"
          submitLabel="Create user"
          pendingLabel="Creating..."
        />
      </section>
    </div>
  );
}

export function InvitationsTab() {
  return (
    <div id="ua-panel-invitations" role="tabpanel" className="ua-tab-panel">
      <UsersAccessProvisioningPanel />
    </div>
  );
}
