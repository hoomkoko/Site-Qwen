import { NextResponse } from 'next/server';
import { generateCsrfToken, CSRF_COOKIE } from '@/lib/csrf';

// GET /api/auth/csrf — returns a CSRF token and sets the cookie
// Call this on app bootstrap if no csrf_token cookie is present
export async function GET() {
  const token = await generateCsrfToken();
  const res = NextResponse.json({ csrfToken: token });

  res.cookies.set(CSRF_COOKIE, token, {
    httpOnly: false,
    sameSite: 'strict',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24, // 24 hours
  });

  return res;
}
