import { Resend } from 'resend';
import { createHmac, timingSafeEqual } from 'crypto';
import { log } from './logger';

// Lazy-init: Resend throws if key is undefined (happens during Docker build)
let _resend: Resend | null = null;
function getResend() {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY || 'placeholder');
  }
  return _resend;
}

const FROM_EMAIL = process.env.FROM_EMAIL || 'Sealand Trip <noreply@sealandtrip.com>';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'info@sealandtrip.com';
const BASE_URL =
  process.env.NEXT_PUBLIC_BASE_URL || 'http://cy7vi947imysmsi3jf1k9pjo.187.124.170.232.sslip.io';

// ─── UNSUBSCRIBE HELPERS ────────────────────────────────────

const UNSUB_SECRET = process.env.JWT_SECRET || 'sealand-unsub-fallback';

export function generateUnsubscribeToken(email: string): string {
  const sig = createHmac('sha256', UNSUB_SECRET).update(email).digest('base64url');
  return Buffer.from(JSON.stringify({ e: email, s: sig })).toString('base64url');
}

export function verifyUnsubscribeToken(token: string): string | null {
  try {
    const { e, s } = JSON.parse(Buffer.from(token, 'base64url').toString());
    if (typeof e !== 'string' || typeof s !== 'string') return null;
    const expected = createHmac('sha256', UNSUB_SECRET).update(e).digest('base64url');
    if (expected.length !== s.length) return null;
    const match = timingSafeEqual(Buffer.from(expected), Buffer.from(s));
    return match ? e : null;
  } catch {
    return null;
  }
}

function unsubscribeFooter(email: string): string {
  const token = generateUnsubscribeToken(email);
  return `
    <div style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center;">
      <p style="color: #94a3b8; font-size: 11px; line-height: 1.6; margin: 0;">
        You received this because you have an account at Sealand Trip.<br/>
        <a href="${BASE_URL}/api/unsubscribe?token=${token}" style="color: #94a3b8; text-decoration: underline;">Unsubscribe from marketing emails</a> ·
        <a href="${BASE_URL}/policies" style="color: #94a3b8; text-decoration: underline;">Privacy Policy</a><br/>
        Sealand Trip, North Cyprus
      </p>
    </div>`;
}

// ─── WELCOME EMAIL ──────────────────────────────────────────

export async function sendVerificationEmail(email: string, token: string) {
  const verifyUrl = `${BASE_URL}/api/auth/verify-email?token=${encodeURIComponent(token)}`;

  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'Verify Your Email — Sealand Trip',
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #1e293b; font-size: 28px; margin: 0;">Verify Your Email</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Thank you for registering at Sealand Trip! Please click the button below to verify your email address:
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verifyUrl}" style="background: #5945ae; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Verify Email
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            This link will expire in 24 hours. If you didn't create this account, you can safely ignore this email.
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="color: #94a3b8; font-size: 12px;">
            If the button doesn't work, copy and paste this URL:<br />
            <a href="${verifyUrl}" style="color: #5945ae; word-break: break-all;">${verifyUrl}</a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', { details: { type: 'verification', error: String(err) } });
  }
}

export async function sendWelcomeEmail(user: { name: string | null; email: string }) {
  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: user.email,
      subject: 'Welcome to Sealand Trip! 🌊',
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #1e293b; font-size: 28px; margin: 0;">Welcome to Sealand Trip!</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Hi ${user.name || 'there'},
          </p>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Thank you for joining Sealand Trip! We're excited to help you discover amazing tours and unforgettable experiences.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${BASE_URL}/tours" style="background: #5945ae; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Explore Tours
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 14px; text-align: center;">
            If you have any questions, feel free to contact us anytime.
          </p>
          ${unsubscribeFooter(user.email)}
        </div>
      `,
    });
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', { details: { type: 'welcome', error: String(err) } });
  }
}

// ─── BOOKING CONFIRMATION ───────────────────────────────────

export async function sendBookingConfirmation(
  booking: {
    id: string;
    adultCount: number;
    childCount: number;
    totalPrice: number;
    createdAt: Date;
  },
  tour: { title: string; slug: string },
  user: { name: string | null; email: string }
) {
  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: user.email,
      subject: `Booking Confirmed: ${tour.title}`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #1e293b; font-size: 28px; margin: 0;">Booking Confirmed! ✅</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Hi ${user.name || 'there'},
          </p>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Your booking has been successfully created. Here are the details:
          </p>
          <div style="background: #f8fafc; border-radius: 12px; padding: 20px; margin: 20px 0; border: 1px solid #e2e8f0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #64748b;">Booking ID</td><td style="padding: 8px 0; font-weight: 600; text-align: right;">${booking.id}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">Tour</td><td style="padding: 8px 0; font-weight: 600; text-align: right;">${tour.title}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">Adults</td><td style="padding: 8px 0; font-weight: 600; text-align: right;">${booking.adultCount}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">Children</td><td style="padding: 8px 0; font-weight: 600; text-align: right;">${booking.childCount}</td></tr>
              <tr style="border-top: 2px solid #e2e8f0;"><td style="padding: 12px 0; color: #1e293b; font-weight: 700;">Total</td><td style="padding: 12px 0; font-weight: 700; text-align: right; color: #5945ae; font-size: 18px;">₺${booking.totalPrice.toFixed(2)}</td></tr>
            </table>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${BASE_URL}/profile?tab=bookings" style="background: #5945ae; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              View My Bookings
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 14px; text-align: center;">
            Thank you for choosing Sealand Trip!
          </p>
        </div>
      `,
    });
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', {
      details: { type: 'booking_confirmation', error: String(err) },
    });
  }
}

// ─── BOOKING STATUS UPDATE ──────────────────────────────────

export async function sendBookingStatusEmail(
  user: { name: string | null; email: string },
  tour: { title: string },
  status: string,
  bookingId: string
) {
  const statusMessages: Record<
    string,
    { subject: string; heading: string; body: string; color: string }
  > = {
    PAID: {
      subject: `Payment Confirmed: ${tour.title}`,
      heading: 'Payment Confirmed! 🎉',
      body: 'Your payment has been received and your booking is now confirmed. Get ready for an amazing experience!',
      color: '#16a34a',
    },
    CANCELLED: {
      subject: `Booking Cancelled: ${tour.title}`,
      heading: 'Booking Cancelled',
      body: "Your booking has been cancelled. If you have any questions, please don't hesitate to contact us.",
      color: '#dc2626',
    },
  };

  const info = statusMessages[status];
  if (!info) return;

  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: user.email,
      subject: info.subject,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: ${info.color}; font-size: 28px; margin: 0;">${info.heading}</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">Hi ${user.name || 'there'},</p>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">${info.body}</p>
          <div style="background: #f8fafc; border-radius: 12px; padding: 16px; margin: 20px 0; border: 1px solid #e2e8f0;">
            <p style="margin: 0; color: #64748b;">Booking ID: <strong>${bookingId}</strong></p>
            <p style="margin: 8px 0 0; color: #64748b;">Tour: <strong>${tour.title}</strong></p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${BASE_URL}/profile?tab=bookings" style="background: #5945ae; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 600;">
              View My Bookings
            </a>
          </div>
        </div>
      `,
    });
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', { details: { type: 'booking_status', error: String(err) } });
  }
}

// ─── PASSWORD RESET ─────────────────────────────────────────

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${BASE_URL}/reset-password?token=${token}`;

  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'Reset Your Password — Sealand Trip',
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #1e293b; font-size: 28px; margin: 0;">Password Reset Request</h1>
          </div>
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            We received a request to reset your password. Click the button below to set a new password:
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background: #5945ae; color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Reset Password
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 14px; line-height: 1.6;">
            This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 30px 0;" />
          <p style="color: #94a3b8; font-size: 12px;">
            If the button doesn't work, copy and paste this URL into your browser:<br />
            <a href="${resetUrl}" style="color: #5945ae; word-break: break-all;">${resetUrl}</a>
          </p>
        </div>
      `,
    });
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', { details: { type: 'password_reset', error: String(err) } });
  }
}

// ─── CONTACT NOTIFICATION (TO ADMIN) ────────────────────────

export async function sendContactNotification(message: {
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
}) {
  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: ADMIN_EMAIL,
      subject: `[Contact Form] ${message.subject}`,
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <h1 style="color: #1e293b; font-size: 24px; margin: 0 0 20px;">New Contact Message</h1>
          <div style="background: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 8px 0; color: #64748b; width: 100px;">Name</td><td style="padding: 8px 0; font-weight: 600;">${message.name}</td></tr>
              <tr><td style="padding: 8px 0; color: #64748b;">Email</td><td style="padding: 8px 0;"><a href="mailto:${message.email}" style="color: #5945ae;">${message.email}</a></td></tr>
              ${message.phone ? `<tr><td style="padding: 8px 0; color: #64748b;">Phone</td><td style="padding: 8px 0;">${message.phone}</td></tr>` : ''}
              <tr><td style="padding: 8px 0; color: #64748b;">Subject</td><td style="padding: 8px 0; font-weight: 600;">${message.subject}</td></tr>
            </table>
          </div>
          <div style="margin-top: 20px; padding: 20px; background: white; border-radius: 12px; border: 1px solid #e2e8f0;">
            <p style="color: #475569; font-size: 15px; line-height: 1.6; white-space: pre-wrap; margin: 0;">${message.message}</p>
          </div>
        </div>
      `,
    });
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', {
      details: { type: 'contact_notification', error: String(err) },
    });
  }
}

// ─── ABANDONED CART RECOVERY EMAIL (B16) ────────────────────

export async function sendAbandonedCartEmail(
  email: string,
  items: { title: string; price: string }[]
) {
  const checkoutUrl = `${BASE_URL}/checkout`;
  const itemsHtml = items
    .map(
      (i) => `
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; color: #334155; font-weight: 500;">${i.title}</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; color: #334155; text-align: right;">${i.price}</td>
    </tr>
  `
    )
    .join('');

  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: email,
      subject: 'You left something behind — Sealand Trip',
      html: `
        <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 40px 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #1e293b; font-size: 26px; margin: 0;">Still thinking it over?</h1>
            <p style="color: #64748b; font-size: 16px; margin-top: 8px;">Your cart is waiting for you</p>
          </div>
          <div style="background: #f8fafc; border-radius: 12px; padding: 20px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr><th style="text-align: left; padding-bottom: 10px; color: #94a3b8; font-size: 13px;">Item</th><th style="text-align: right; padding-bottom: 10px; color: #94a3b8; font-size: 13px;">Price</th></tr>
              ${itemsHtml}
            </table>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${checkoutUrl}" style="background: #5945ae; color: white; padding: 14px 36px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Complete Your Booking
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 13px; text-align: center; line-height: 1.6;">
            Spots fill up fast — we'd hate for you to miss out!<br />
            If you have any questions, reply to this email or <a href="${BASE_URL}/contact" style="color: #5945ae;">contact us</a>.
          </p>
          ${unsubscribeFooter(email)}
        </div>
      `,
    });
    return true;
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', { details: { type: 'abandoned_cart', error: String(err) } });
    return false;
  }
}

// ─── GUEST BOOKING INVITE ──────────────────────────────────

export async function sendGuestBookingInvite(
  guest: { name: string | null; email: string },
  bookingId: string,
  tourTitle: string
) {
  const registerUrl = `${BASE_URL}/register?email=${encodeURIComponent(guest.email)}&ref=guest_booking&bookingId=${bookingId}`;
  try {
    await getResend().emails.send({
      from: FROM_EMAIL,
      to: guest.email,
      subject: `Rezervasyonunuz onaylandı — Hesabınızı oluşturun | Sealand Trip`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <h2 style="color: #5945ae;">Rezervasyonunuz onaylandı! 🎉</h2>
          <p>Merhaba ${guest.name ?? 'Misafir'},</p>
          <p><strong>${tourTitle}</strong> turunuza rezervasyonunuz başarıyla oluşturuldu.</p>
          <p style="margin-top: 24px;">Rezervasyon geçmişinizi görüntülemek, iptal taleplerini yönetmek ve gelecekteki rezervasyonlarda sadakat puanı kazanmak için bir Sealand Trip hesabı oluşturun:</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${registerUrl}" style="background: #5945ae; color: white; padding: 14px 36px; border-radius: 12px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Hesap Oluştur
            </a>
          </div>
          <p style="color: #94a3b8; font-size: 13px; text-align: center;">
            Soru ve talepleriniz için <a href="${BASE_URL}/contact" style="color: #5945ae;">bize ulaşın</a>.
          </p>
          ${unsubscribeFooter(guest.email)}
        </div>
      `,
    });
    return true;
  } catch (err) {
    log('error', 'EMAIL_SEND_FAILED', {
      details: { type: 'guest_booking_invite', error: String(err) },
    });
    return false;
  }
}

// ─── GENERIC SEND (FOR EMAIL SCHEDULER) ─────────────────────

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  await getResend().emails.send({ from: FROM_EMAIL, to, subject, html, text });
}
