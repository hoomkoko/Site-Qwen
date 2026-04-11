import { AuthError, requireAuth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { log } from '@/lib/logger';

interface CheckoutUserContact {
  firstName: string;
  lastName?: string;
  email: string;
}

export async function resolveCheckoutUser(contact: CheckoutUserContact) {
  try {
    return await requireAuth();
  } catch (err) {
    if (!(err instanceof AuthError)) throw err;

    const email = contact.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing && !existing.isGuest) {
      throw new AuthError('This email is registered. Please log in to continue.', 400);
    }

    if (existing?.isGuest) {
      return existing;
    }

    const created = await prisma.user.create({
      data: {
        email,
        name: `${contact.firstName} ${contact.lastName ?? ''}`.trim(),
        isGuest: true,
      },
    });

    log('info', 'GUEST_USER_CREATED', {
      userId: created.id,
      details: { email },
    });

    return created;
  }
}
