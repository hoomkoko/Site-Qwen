export const dynamic = 'force-dynamic';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword, createToken, setSessionCookie } from '@/lib/auth';
import { errorResponse, successResponse } from '@/lib/api-utils';
import { registerSchema, validateBody } from '@/lib/validations';
import { sendVerificationEmail } from '@/lib/email';
import { verifyCaptcha } from '@/lib/captcha';
import { log } from '@/lib/logger';
import { randomBytes } from 'crypto';

function generateReferralCode(): string {
  return 'REF-' + randomBytes(3).toString('hex').toUpperCase();
}

export async function POST(req: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return errorResponse('Invalid JSON body', 400);
    }

    const validation = validateBody(registerSchema, body);
    if (!validation.success) return validation.response;

    const {
      name,
      email,
      password,
      captchaToken,
      referralCode: appliedReferralCode,
    } = validation.data;

    // Verify CAPTCHA — only enforce when hCaptcha secret is configured
    if (captchaToken) {
      const valid = await verifyCaptcha(captchaToken);
      if (!valid) return errorResponse('CAPTCHA verification failed', 400);
    } else if (process.env.HCAPTCHA_SECRET_KEY) {
      return errorResponse('CAPTCHA token is required', 400);
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return errorResponse('Email already registered', 409);

    const hashedPassword = await hashPassword(password);
    const verificationToken = randomBytes(32).toString('hex');
    // Generate a unique referral code for the new user
    let referralCode: string | null = null;
    for (let i = 0; i < 5; i++) {
      const candidate = generateReferralCode();
      const conflict = await prisma.user.findUnique({
        where: { referralCode: candidate },
        select: { id: true },
      });
      if (!conflict) {
        referralCode = candidate;
        break;
      }
    }
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, verificationToken, referralCode },
    });

    // Apply referral code if provided
    if (appliedReferralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: appliedReferralCode.trim().toUpperCase() },
        select: { id: true },
      });
      if (referrer && referrer.id !== user.id) {
        await prisma.referral
          .create({
            data: {
              referrerId: referrer.id,
              referredId: user.id,
              code: appliedReferralCode.trim().toUpperCase(),
            },
          })
          .catch(() => {
            /* ignore duplicate */
          });
      }
    }

    const token = await createToken(user);
    await setSessionCookie(token);

    const { password: _, verificationToken: __, ...safeUser } = user;

    log('info', 'USER_REGISTER', { userId: user.id, details: { email } });

    // Send verification email (non-blocking)
    if (user.email) {
      sendVerificationEmail(user.email, verificationToken);
    }

    return successResponse({ user: safeUser, token }, 201);
  } catch (err: unknown) {
    log('error', 'REGISTER_ERROR', { details: { error: String(err) } });
    return errorResponse('Internal server error', 500);
  }
}
