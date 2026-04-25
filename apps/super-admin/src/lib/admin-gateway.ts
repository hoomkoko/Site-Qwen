import type { AdminGatewayErrorResponse } from '@sealand/admin-sdk';

const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'x-csrf-token';
const CSRF_EXCLUDE_PATHS = [
  '/api/payments/callback',
  '/api/cron/cleanup',
  '/api/cron/emails',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/verify-email',
  '/api/auth/csrf',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
];

export class AdminGatewayError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getAdminGatewayBaseUrl() {
  const candidate =
    process.env.SEALAND_ADMIN_GATEWAY_URL ??
    process.env.STOREFRONT_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_STOREFRONT_URL ??
    'http://127.0.0.1:3000';

  return candidate.replace(/\/+$/, '');
}

export function getStorefrontPublicBaseUrl() {
  const candidates = [
    process.env.SEALAND_STOREFRONT_PUBLIC_URL,
    process.env.STOREFRONT_PUBLIC_URL,
    process.env.NEXT_PUBLIC_STOREFRONT_URL,
    process.env.NEXT_PUBLIC_BASE_URL,
    process.env.SEALAND_ADMIN_GATEWAY_URL,
    process.env.STOREFRONT_INTERNAL_URL,
  ];
  const allowLocalhost = process.env.NODE_ENV !== 'production';

  for (const rawCandidate of candidates) {
    if (!rawCandidate) {
      continue;
    }

    const candidate = rawCandidate.trim();
    if (!candidate) {
      continue;
    }

    try {
      const parsed = new URL(candidate);
      const host = parsed.hostname.toLowerCase();

      if (host === 'localhost' || host === '127.0.0.1') {
        if (allowLocalhost) {
          return parsed.origin.replace(/\/+$/, '');
        }
        continue;
      }

      if (host.includes('-admin.')) {
        parsed.hostname = host.replace('-admin.', '.');
        return parsed.origin.replace(/\/+$/, '');
      }

      if (
        host.includes('coolify') ||
        host.includes('internal') ||
        host === 'app' ||
        host === 'storefront'
      ) {
        continue;
      }

      return parsed.origin.replace(/\/+$/, '');
    } catch {
      continue;
    }
  }

  return 'https://sitesealandtrip.duckdns.org';
}

export function resolveStorefrontAssetUrl(url: string | null | undefined) {
  const normalized = typeof url === 'string' ? url.trim() : '';
  if (!normalized) return '';
  if (/^https?:\/\//i.test(normalized)) return normalized;
  if (normalized.startsWith('//')) return `https:${normalized}`;
  if (normalized.startsWith('/')) return `${getStorefrontPublicBaseUrl()}${normalized}`;
  if (normalized.startsWith('public/')) {
    return `${getStorefrontPublicBaseUrl()}/${normalized.replace(/^public\//, '')}`;
  }
  return `${getStorefrontPublicBaseUrl()}/${normalized.replace(/^\.?\//, '')}`;
}

async function buildForwardedCookieHeader() {
  const { cookies } = await import('next/headers');
  const cookieStore = await cookies();
  const forwardedCookies = cookieStore.getAll();

  if (!forwardedCookies.length) {
    return null;
  }

  return forwardedCookies.map((cookie) => `${cookie.name}=${cookie.value}`).join('; ');
}

function isMutationMethod(method: string | null | undefined) {
  return method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
}

function isCsrfExcludedPath(path: string) {
  const pathname = path.split('?')[0] || path;
  return CSRF_EXCLUDE_PATHS.some((excludedPath) => pathname.startsWith(excludedPath));
}

function upsertCookieValue(cookieHeader: string | null, name: string, value: string) {
  const nextCookie = `${name}=${value}`;
  const existingCookies =
    cookieHeader
      ?.split(';')
      .map((cookie) => cookie.trim())
      .filter((cookie) => cookie.length > 0 && !cookie.startsWith(`${name}=`)) ?? [];

  return [...existingCookies, nextCookie].join('; ');
}

async function fetchStorefrontCsrfToken(baseUrl: string, forwardedCookies: string | null) {
  let response: Response;

  try {
    response = await fetch(`${baseUrl}/api/auth/csrf`, {
      headers: {
        accept: 'application/json',
        ...(forwardedCookies ? { cookie: forwardedCookies } : {}),
      },
      cache: 'no-store',
    });
  } catch {
    throw new AdminGatewayError('The storefront CSRF token endpoint is unavailable.', 503);
  }

  if (!response.ok) {
    throw new AdminGatewayError(
      'The storefront CSRF token endpoint rejected the request.',
      response.status
    );
  }

  const payload = (await response.json().catch(() => null)) as { csrfToken?: unknown } | null;
  const csrfToken = typeof payload?.csrfToken === 'string' ? payload.csrfToken : null;

  if (!csrfToken) {
    throw new AdminGatewayError(
      'The storefront CSRF token endpoint returned an invalid token.',
      502
    );
  }

  return csrfToken;
}

export async function fetchAdminGateway<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const isFormDataBody = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const method = (init?.method ?? 'GET').toUpperCase();
  const baseUrl = getAdminGatewayBaseUrl();

  if (!headers.has('accept')) {
    headers.set('accept', 'application/json');
  }

  if (init?.body && !headers.has('content-type') && !isFormDataBody) {
    headers.set('content-type', 'application/json');
  }

  const forwardedCookies = await buildForwardedCookieHeader();
  const needsCsrf = isMutationMethod(method);
  const needsStorefrontCsrf = needsCsrf && !isCsrfExcludedPath(path);

  if (needsStorefrontCsrf) {
    const csrfToken = await fetchStorefrontCsrfToken(baseUrl, forwardedCookies);
    headers.set('cookie', upsertCookieValue(forwardedCookies, CSRF_COOKIE_NAME, csrfToken));
    headers.set(CSRF_HEADER_NAME, csrfToken);
  } else if (forwardedCookies) {
    headers.set('cookie', forwardedCookies);
  }

  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      cache: 'no-store',
    });
  } catch {
    throw new AdminGatewayError('The storefront admin gateway is unavailable.', 503);
  }

  let payload: unknown = null;

  if (response.status !== 204) {
    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => null);
    } else {
      const text = await response.text().catch(() => '');
      payload = text ? { error: text } : null;
    }
  }

  if (!response.ok) {
    const errorPayload = payload as Partial<AdminGatewayErrorResponse> | null;
    const message =
      errorPayload && typeof errorPayload.error === 'string'
        ? errorPayload.error
        : 'The storefront admin gateway rejected the request.';

    throw new AdminGatewayError(message, response.status);
  }

  return payload as T;
}
