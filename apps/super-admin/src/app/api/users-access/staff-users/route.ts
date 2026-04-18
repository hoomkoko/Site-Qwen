export const dynamic = 'force-dynamic';

import { NextRequest, NextResponse } from 'next/server';

import { canAccessSurface } from '@/components/shell/super-admin-route-inventory';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import { extractCreateStaffUserTempPassword } from '@/lib/super-admin-users-access-utils';

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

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

  if (!email) {
    return jsonError('Email is required.', 400);
  }

  if (!role || role === 'CUSTOMER') {
    return jsonError('A valid admin role is required.', 400);
  }

  try {
    const result = await fetchAdminGateway<unknown>('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, role }),
    });

    const tempPassword = extractCreateStaffUserTempPassword(result);

    return NextResponse.json({
      status: 'success',
      message: tempPassword
        ? `Staff user created. Temporary password: ${tempPassword}`
        : 'Staff user created. Temporary password was not returned by the admin gateway.',
      tempPassword,
    });
  } catch (error) {
    if (error instanceof AdminGatewayError) {
      return jsonError(error.message, error.status);
    }

    return jsonError('Failed to create user. Please try again.', 500);
  }
}
