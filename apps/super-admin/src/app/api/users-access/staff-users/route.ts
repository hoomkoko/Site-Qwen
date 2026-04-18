export const dynamic = 'force-dynamic';

import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';

import { canAccessSurface } from '@/components/shell/super-admin-route-inventory';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import {
  extractCreatedStaffUserId,
  extractCreateStaffUserTempPassword,
} from '@/lib/super-admin-users-access-utils';

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

type StaffUserProvisionMode = 'create' | 'invite';

async function requireUsersAccessSession() {
  const session = await getSuperAdminSession();

  if (!session) {
    return { ok: false as const, response: jsonError('Unauthorized', 401) };
  }

  if (!canAccessSurface('users', session.role)) {
    return { ok: false as const, response: jsonError('Forbidden', 403) };
  }

  return { ok: true as const, session };
}

function readOptionalString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function readProvisionMode(value: unknown): StaffUserProvisionMode {
  return value === 'invite' ? 'invite' : 'create';
}

async function createStaffUserRecord(input: { name: string | null; email: string; role: string }) {
  const result = await fetchAdminGateway<unknown>('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  const id = extractCreatedStaffUserId(result);
  if (!id) {
    throw new Error('The admin gateway returned an incomplete user payload.');
  }

  return {
    id,
    tempPassword: extractCreateStaffUserTempPassword(result),
  };
}

async function triggerInviteDelivery(userId: string) {
  try {
    await fetchAdminGateway(`/api/admin/users/${userId}/invite`, {
      method: 'POST',
    });
    return true;
  } catch {
    try {
      await fetchAdminGateway(`/api/admin/users/${userId}/resend-invite`, {
        method: 'POST',
      });
      return true;
    } catch {
      return false;
    }
  }
}

export async function POST(request: NextRequest) {
  const access = await requireUsersAccessSession();
  if (!access.ok) {
    return access.response;
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid request body.', 400);
  }

  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const name = readOptionalString(record.name);
  const email = readOptionalString(record.email)?.toLowerCase() ?? null;
  const role = readOptionalString(record.role);
  const mode = readProvisionMode(record.mode);

  if (!email) {
    return jsonError('Email is required.', 400);
  }

  if (!role || role === 'CUSTOMER') {
    return jsonError('A valid admin role is required.', 400);
  }

  try {
    const created = await createStaffUserRecord({ name, email, role });
    const tempPassword = created.tempPassword;
    let message: string;

    if (mode === 'invite') {
      const inviteDelivered = await triggerInviteDelivery(created.id);
      message = inviteDelivered
        ? 'Staff invite created and invite delivery triggered.'
        : tempPassword
          ? `Staff user created. Invite delivery is not configured yet; use temporary password ${tempPassword}.`
          : 'Staff user created. Invite delivery is not configured yet.';
    } else {
      message = tempPassword
        ? `Staff user created. Temporary password: ${tempPassword}`
        : 'Staff user created. Temporary password was not returned by the admin gateway.';
    }

    revalidatePath('/users-access');
    revalidatePath('/dashboard');

    return NextResponse.json({
      status: 'success',
      message,
      tempPassword,
    });
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return jsonError(error.message, error.status);
    }

    return jsonError(
      error instanceof Error && error.message.includes('incomplete user payload')
        ? error.message
        : 'Failed to create user. Please try again.',
      error instanceof Error && error.message.includes('incomplete user payload') ? 502 : 500
    );
  }
}
