import { superAdminTelemetryEventSchema } from '@sealand/validation';
import { NextResponse } from 'next/server';

import { getSuperAdminSession } from '@/lib/super-admin-auth';

export async function POST(request: Request) {
  const session = await getSuperAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  const parsed = superAdminTelemetryEventSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? 'Invalid telemetry event.',
      },
      { status: 400 }
    );
  }

  console.info('[super-admin-telemetry]', JSON.stringify(parsed.data));

  return NextResponse.json({ ok: true });
}
