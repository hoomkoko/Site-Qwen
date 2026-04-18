'use server';

import { revalidatePath } from 'next/cache';

import { fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import type { StudioMutationState } from '@/app/(protected)/catalog/actions';

export type { StudioMutationState };

function revalidateUsersSurfaces() {
  revalidatePath('/users-access');
  revalidatePath('/dashboard');
}

type CreateStaffUserRecordResult =
  | {
      result: {
        id: string;
        name: string | null;
        email: string;
        role: string;
        tempPassword: string;
      };
    }
  | { error: StudioMutationState };

async function createStaffUserRecord(formData: FormData): Promise<CreateStaffUserRecordResult> {
  const name = (formData.get('name') as string | null)?.trim() || null;
  const email = (formData.get('email') as string | null)?.trim().toLowerCase() || null;
  const role = (formData.get('role') as string | null)?.trim() || null;

  if (!email) {
    return { error: { status: 'error', message: 'Email is required.' } as StudioMutationState };
  }

  if (!role || role === 'CUSTOMER') {
    return {
      error: { status: 'error', message: 'A valid admin role is required.' } as StudioMutationState,
    };
  }

  try {
    const result = await fetchAdminGateway<{
      id: string;
      name: string | null;
      email: string;
      role: string;
      tempPassword: string;
    }>('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, role }),
    });

    return { result };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.message.includes('409')
        ? 'A user with this email already exists.'
        : 'Failed to create user. Please try again.';
    return { error: { status: 'error', message } as StudioMutationState };
  }
}

// ─── Create staff user ────────────────────────────────────────────────────────

export async function createStaffUserAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState & { tempPassword?: string }> {
  await requireSuperAdminSurfaceAccess('users');

  const created = await createStaffUserRecord(formData);
  if ('error' in created) {
    return created.error;
  }

  revalidateUsersSurfaces();
  return {
    status: 'success',
    message: `Staff user created. Temporary password: ${created.result.tempPassword}`,
    tempPassword: created.result.tempPassword,
  };
}

export async function inviteStaffUserAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState & { tempPassword?: string }> {
  await requireSuperAdminSurfaceAccess('users');

  const created = await createStaffUserRecord(formData);
  if ('error' in created) {
    return created.error;
  }

  let inviteDelivered = false;
  try {
    await fetchAdminGateway(`/api/admin/users/${created.result.id}/invite`, {
      method: 'POST',
    });
    inviteDelivered = true;
  } catch {
    try {
      await fetchAdminGateway(`/api/admin/users/${created.result.id}/resend-invite`, {
        method: 'POST',
      });
      inviteDelivered = true;
    } catch {
      inviteDelivered = false;
    }
  }

  revalidateUsersSurfaces();
  return {
    status: 'success',
    message: inviteDelivered
      ? 'Staff invite created and invite delivery triggered.'
      : `Staff user created. Invite delivery is not configured yet; use temporary password ${created.result.tempPassword}.`,
    tempPassword: created.result.tempPassword,
  };
}

// ─── Update user role ─────────────────────────────────────────────────────────

export async function updateUserRoleAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('users');

  const userId = formData.get('userId') as string | null;
  const role = formData.get('role') as string | null;

  if (!userId) return { status: 'error', message: 'User ID is required.' };
  if (!role || role === 'CUSTOMER')
    return { status: 'error', message: 'A valid admin role is required.' };

  try {
    await fetchAdminGateway(`/api/admin/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });

    revalidateUsersSurfaces();
    return { status: 'success', message: 'Role updated.' };
  } catch {
    return { status: 'error', message: 'Failed to update role. Please try again.' };
  }
}

// ─── Suspend user (set role to CUSTOMER) ─────────────────────────────────────

export async function suspendUserAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('users');

  const userId = formData.get('userId') as string | null;
  if (!userId) return { status: 'error', message: 'User ID is required.' };

  try {
    await fetchAdminGateway(`/api/admin/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'CUSTOMER' }),
    });

    revalidateUsersSurfaces();
    return { status: 'success', message: 'User suspended. Access revoked.' };
  } catch {
    return { status: 'error', message: 'Failed to suspend user. Please try again.' };
  }
}

// ─── Reactivate user (restore previous role) ─────────────────────────────────

export async function reactivateUserAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('users');

  const userId = formData.get('userId') as string | null;
  const previousRole = formData.get('previousRole') as string | null;

  if (!userId) return { status: 'error', message: 'User ID is required.' };
  const roleToRestore = previousRole && previousRole !== 'CUSTOMER' ? previousRole : 'EDITOR';

  try {
    await fetchAdminGateway(`/api/admin/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: roleToRestore }),
    });

    revalidateUsersSurfaces();
    return { status: 'success', message: 'User reactivated. Access restored.' };
  } catch {
    return { status: 'error', message: 'Failed to reactivate user. Please try again.' };
  }
}

// —— Resend invite ——---------------------------------------------------------

export async function resendInviteAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState> {
  await requireSuperAdminSurfaceAccess('users');

  const userId = formData.get('userId') as string | null;
  if (!userId) return { status: 'error', message: 'User ID is required.' };

  try {
    try {
      await fetchAdminGateway(`/api/admin/users/${userId}/resend-invite`, {
        method: 'POST',
      });
    } catch {
      await fetchAdminGateway(`/api/admin/users/${userId}/invite`, {
        method: 'POST',
      });
    }

    revalidateUsersSurfaces();
    return { status: 'success', message: 'Invite resent.' };
  } catch {
    return { status: 'error', message: 'Failed to resend invite. Please try again.' };
  }
}
