import { NextRequest, NextResponse } from 'next/server';

import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';

function handleGatewayError(error: unknown) {
  if (error instanceof AdminGatewayError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }

  return NextResponse.json({ error: 'The editor session bridge failed.' }, { status: 500 });
}

export async function GET(req: NextRequest) {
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
