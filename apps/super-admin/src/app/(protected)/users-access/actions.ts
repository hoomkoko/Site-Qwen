'use server';

import { revalidatePath } from 'next/cache';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import { extractCreateStaffUserTempPassword } from '@/lib/super-admin-users-access-utils';
import type { StudioMutationState } from '@/app/(protected)/catalog/actions';

export type { StudioMutationState };

function revalidateUsersSurfaces() {
  revalidatePath('/users-access');
  revalidatePath('/dashboard');
}

// ─── Create staff user ────────────────────────────────────────────────────────

export async function createStaffUserAction(
  _prev: StudioMutationState,
  formData: FormData
): Promise<StudioMutationState & { tempPassword?: string }> {
  await requireSuperAdminSurfaceAccess('users');

  const name = (formData.get('name') as string | null)?.trim() || null;
  const email = (formData.get('email') as string | null)?.trim().toLowerCase() || null;
  const role = (formData.get('role') as string | null)?.trim() || null;

  if (!email) return { status: 'error', message: 'Email is required.' };
  if (!role || role === 'CUSTOMER')
    return { status: 'error', message: 'A valid admin role is required.' };

  try {
    const result = await fetchAdminGateway<unknown>('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, role }),
    });
    const tempPassword = extractCreateStaffUserTempPassword(result);

    revalidateUsersSurfaces();
    return {
      status: 'success',
      message: tempPassword
        ? `Staff user created. Temporary password: ${tempPassword}`
        : 'Staff user created. Temporary password was not returned by the admin gateway.',
      tempPassword: tempPassword ?? undefined,
    };
  } catch (err: unknown) {
    const message =
      err instanceof AdminGatewayError && err.status === 409
        ? 'A user with this email already exists.'
        : err instanceof AdminGatewayError && err.status < 500 && err.message.trim().length > 0
          ? err.message
          : 'Failed to create user. Please try again.';
    return { status: 'error', message };
  }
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
