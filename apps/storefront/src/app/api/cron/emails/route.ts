export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { processScheduledEmails, processAbandonedCartEmails } from '@/lib/email-scheduler';
import { log } from '@/lib/logger';

const CRON_SECRET = process.env.CRON_SECRET;

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  if (!CRON_SECRET || authHeader !== `Bearer ${CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const scheduled = await processScheduledEmails();
    const abandoned = await processAbandonedCartEmails();

    const result = {
      scheduled,
      abandoned,
      timestamp: new Date().toISOString(),
    };

    log('info', 'CRON_EMAILS_COMPLETE', { details: result });

    return NextResponse.json(result);
  } catch (err) {
    log('error', 'CRON_EMAILS_ERROR', { details: { error: String(err) } });
    return NextResponse.json({ error: 'Email processing failed' }, { status: 500 });
  }
}
