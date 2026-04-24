import { NextRequest, NextResponse } from 'next/server';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { getSuperAdminSession } from '@/lib/super-admin-auth';
import { canAccessSurface } from '@/components/shell/super-admin-route-inventory';

function handleGatewayError(error: unknown) {
  if (error instanceof AdminGatewayError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  return NextResponse.json({ error: 'The editor session bridge failed.' }, { status: 500 });
}

async function requireEditorSessionAccess() {
  const session = await getSuperAdminSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!canAccessSurface('tours', session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return null;
}

export async function GET(req: NextRequest) {
  const accessError = await requireEditorSessionAccess();
  if (accessError) {
    return accessError;
  }

  const search = req.nextUrl.searchParams.toString();

  try {
    const data = await fetchAdminGateway(
      `/api/admin/catalog/editor-sessions${search ? `?${search}` : ''}`
    );
    return NextResponse.json(data);
  } catch (error) {
    return handleGatewayError(error);
  }
}

export async function POST(req: NextRequest) {
  const accessError = await requireEditorSessionAccess();
  if (accessError) {
    return accessError;
  }

  try {
    const body = await req.json();
    const data = await fetchAdminGateway('/api/admin/catalog/editor-sessions', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleGatewayError(error);
  }
}

export async function DELETE(req: NextRequest) {
  const accessError = await requireEditorSessionAccess();
  if (accessError) {
    return accessError;
  }

  try {
    const body = await req.json();
    const data = await fetchAdminGateway('/api/admin/catalog/editor-sessions', {
      method: 'DELETE',
      body: JSON.stringify(body),
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleGatewayError(error);
  }
}
