export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';

import { canAccessSurface } from '@/components/shell/super-admin-route-inventory';
import { getBookingDetail } from '@/lib/super-admin-bookings-data';
import { getSuperAdminSession } from '@/lib/super-admin-auth';

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSuperAdminSession();

  if (!session) {
    return jsonError('Unauthorized', 401);
  }

  if (!canAccessSurface('bookings', session.role)) {
    return jsonError('Forbidden', 403);
  }

  const { id } = await context.params;

  try {
    const booking = await getBookingDetail(id);
    return NextResponse.json(booking);
  } catch {
    return jsonError('Booking detail could not be loaded.', 500);
  }
}
