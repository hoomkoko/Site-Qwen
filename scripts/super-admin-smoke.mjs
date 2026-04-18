#!/usr/bin/env node

/**
 * Super-admin production smoke verification.
 *
 * Required:
 * - SUPER_ADMIN_BASE_URL
 * - STOREFRONT_BASE_URL
 *
 * Optional authenticated checks:
 * - SUPER_ADMIN_SMOKE_EMAIL
 * - SUPER_ADMIN_SMOKE_PASSWORD
 * - SUPER_ADMIN_SMOKE_REQUIRE_AUTH=true|false
 */

const superAdminBase = (process.env.SUPER_ADMIN_BASE_URL || '').replace(/\/+$/, '');
const storefrontBase = (process.env.STOREFRONT_BASE_URL || '').replace(/\/+$/, '');
const smokeEmail = process.env.SUPER_ADMIN_SMOKE_EMAIL || '';
const smokePassword = process.env.SUPER_ADMIN_SMOKE_PASSWORD || '';
const requireAuth =
  (process.env.SUPER_ADMIN_SMOKE_REQUIRE_AUTH || 'false').toLowerCase() === 'true';
const allowDegradedHealth =
  (process.env.SUPER_ADMIN_SMOKE_ALLOW_DEGRADED_HEALTH || 'false').toLowerCase() === 'true';

if (!superAdminBase || !storefrontBase) {
  console.error('Missing SUPER_ADMIN_BASE_URL or STOREFRONT_BASE_URL.');
  process.exit(1);
}

const checks = [];
const failures = [];

async function runCheck(name, fn) {
  const startedAt = Date.now();

  try {
    await fn();
    checks.push({ name, ok: true, durationMs: Date.now() - startedAt });
  } catch (error) {
    failures.push({
      name,
      error: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    checks.push({ name, ok: false, durationMs: Date.now() - startedAt });
  }
}

function extractSessionCookie(response) {
  const rawSetCookie = response.headers.get('set-cookie');
  if (!rawSetCookie) {
    return null;
  }

  const sessionMatch = rawSetCookie.match(/(?:^|,\s*)(sealand_token=[^;]+)/);
  if (sessionMatch?.[1]) {
    return sessionMatch[1].trim();
  }

  const firstPart = rawSetCookie.split(';')[0]?.trim();
  return firstPart || null;
}

async function fetchJson(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      accept: 'application/json',
      ...(init.headers || {}),
    },
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  return { response, payload };
}

function assertStatus(response, expected, context, payload) {
  if (response.status === expected) {
    return;
  }

  const details =
    payload && typeof payload === 'object' ? JSON.stringify(payload).slice(0, 300) : '';
  throw new Error(
    `${context} expected ${expected}, received ${response.status}${details ? ` (${details})` : ''}`
  );
}

async function main() {
  await runCheck('super-admin health', async () => {
    const { response, payload } = await fetchJson(`${superAdminBase}/api/health`);

    if (allowDegradedHealth) {
      if (response.status !== 200 && response.status !== 503) {
        throw new Error(`Expected 200 or 503, received ${response.status}`);
      }
      return;
    }

    assertStatus(response, 200, 'super-admin /api/health', payload);
  });

  await runCheck('storefront health', async () => {
    const { response, payload } = await fetchJson(`${storefrontBase}/api/health`);

    if (allowDegradedHealth) {
      if (response.status !== 200 && response.status !== 503) {
        throw new Error(`Expected 200 or 503, received ${response.status}`);
      }
      return;
    }

    assertStatus(response, 200, 'storefront /api/health', payload);
  });

  const canRunAuthChecks = Boolean(smokeEmail && smokePassword);
  if (!canRunAuthChecks && requireAuth) {
    failures.push({
      name: 'auth prerequisites',
      error:
        'SUPER_ADMIN_SMOKE_REQUIRE_AUTH=true but SUPER_ADMIN_SMOKE_EMAIL/PASSWORD were not provided.',
      durationMs: 0,
    });
  }

  if (canRunAuthChecks) {
    let sessionCookie = null;
    let firstTourId = null;

    await runCheck('staff login', async () => {
      const { response, payload } = await fetchJson(`${storefrontBase}/api/auth/login`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          email: smokeEmail,
          password: smokePassword,
        }),
      });

      assertStatus(response, 200, 'storefront /api/auth/login', payload);
      sessionCookie = extractSessionCookie(response);

      if (!sessionCookie) {
        throw new Error('Login succeeded but no session cookie was returned.');
      }
    });

    const adminHeaders = sessionCookie ? { cookie: sessionCookie } : {};
    const protectedChecks = [
      { name: 'admin tours', path: '/api/admin/tours?limit=1' },
      { name: 'catalog releases', path: '/api/admin/catalog/releases?limit=5' },
      { name: 'catalog versions', path: '/api/admin/catalog/versions?limit=5' },
      { name: 'catalog qa issues', path: '/api/admin/catalog/qa-issues?limit=5' },
      { name: 'homepage admin state', path: '/api/admin/homepage' },
    ];

    for (const check of protectedChecks) {
      await runCheck(check.name, async () => {
        const { response, payload } = await fetchJson(`${storefrontBase}${check.path}`, {
          headers: adminHeaders,
        });
        assertStatus(response, 200, check.path, payload);

        if (check.name === 'admin tours') {
          firstTourId =
            payload && typeof payload === 'object' && Array.isArray(payload.tours)
              ? payload.tours[0]?.id ?? null
              : null;
        }
      });
    }

    await runCheck('catalog editor sessions', async () => {
      if (!firstTourId) {
        throw new Error('No tour id available from /api/admin/tours to test editor sessions.');
      }

      const path = `/api/admin/catalog/editor-sessions?entityType=Tour&entityId=${encodeURIComponent(firstTourId)}`;
      const { response, payload } = await fetchJson(`${storefrontBase}${path}`, {
        headers: adminHeaders,
      });
      assertStatus(response, 200, path, payload);
    });
  }

  console.log('\nSuper-admin smoke results');
  for (const check of checks) {
    console.log(`- ${check.ok ? 'PASS' : 'FAIL'} ${check.name} (${check.durationMs}ms)`);
  }

  if (failures.length) {
    console.error('\nFailures');
    for (const failure of failures) {
      console.error(`- ${failure.name}: ${failure.error}`);
    }
    process.exit(1);
  }

  console.log('\nSmoke verification passed.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
