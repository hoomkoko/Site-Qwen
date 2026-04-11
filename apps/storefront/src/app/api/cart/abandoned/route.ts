import { NextRequest, NextResponse } from 'next/server';
import { sendAbandonedCartEmail } from '@/lib/email';
import { log } from '@/lib/logger';

// POST — Send abandoned cart recovery email
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, items } = body;

    if (!email || !items?.length) {
      return NextResponse.json({ error: 'Email and items required' }, { status: 400 });
    }

    // Basic email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Invalid email' }, { status: 400 });
    }

    // Limit items to prevent abuse
    const safeItems = items.slice(0, 10).map((i: Record<string, unknown>) => ({
      title: String(i.title || 'Tour').slice(0, 200),
      price: String(i.price || '').slice(0, 50),
    }));

    const sent = await sendAbandonedCartEmail(email, safeItems);

    if (sent) {
      log('info', 'ABANDONED_CART_EMAIL_SENT', { details: { email } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  } catch (err) {
    log('error', 'ABANDONED_CART_API_ERROR', { details: { error: String(err) } });
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
