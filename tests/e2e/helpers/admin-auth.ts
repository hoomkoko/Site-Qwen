import { type Page, type BrowserContext } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@sealandtrip.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'sealandadmin123!';
const CUSTOMER_EMAIL = process.env.E2E_CUSTOMER_EMAIL || 'customer@sealandtrip.com';
const CUSTOMER_PASSWORD = process.env.E2E_CUSTOMER_PASSWORD || 'sealandcustomer123!';
const STAFF_PASSWORD = process.env.E2E_STAFF_PASSWORD || 'sealandstaff123!';
const FINANCE_EMAIL = process.env.E2E_FINANCE_EMAIL || 'finance@sealandtrip.com';
const CONTENT_MANAGER_EMAIL = process.env.E2E_CONTENT_MANAGER_EMAIL || 'content@sealandtrip.com';
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3001';

const cachedSessions = new Map<string, Awaited<BrowserContext['cookies']>>();

async function gotoAppPath(page: Page, path: string) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      return;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isTransientDevNavigationError =
        message.includes('ERR_ABORTED') || message.includes('frame was detached');

      if (!isTransientDevNavigationError || attempt === 1) {
        throw error;
      }

      await page.waitForTimeout(1_000);
    }
  }
}

async function submitLoginForm(page: Page, email: string, password: string) {
  await gotoAppPath(page, '/login');
  await page.locator('input[name="email"]').waitFor({ state: 'visible', timeout: 10_000 });
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('form').getByRole('button', { name: /login/i }).click();
}

async function waitForLoginResult(page: Page, expectedUrl: RegExp, email: string) {
  try {
    await page.waitForURL(expectedUrl, { timeout: 10_000 });
    return;
  } catch {
    const errorMessage = (
      await page
        .locator('form p')
        .last()
        .textContent()
        .catch(() => null)
    )?.trim();
    throw new Error(
      errorMessage
        ? `Login failed for ${email}: ${errorMessage}`
        : `Login failed for ${email}: stayed on ${page.url()}`
    );
  }
}

async function restoreCachedSession(page: Page, email: string, destination: string) {
  const cookies = cachedSessions.get(email) ?? null;
  if (!cookies?.length) return false;

  await page.context().addCookies(cookies);
  await gotoAppPath(page, destination);

  return !/\/login/.test(page.url());
}

async function loginWithCredentials(
  page: Page,
  email: string,
  password: string,
  destination: string,
  expectedUrl: RegExp
) {
  if (await restoreCachedSession(page, email, destination)) {
    await page.waitForURL(new RegExp(destination.replace('/', '\\/')), { timeout: 10_000 });
    return;
  }

  await submitLoginForm(page, email, password);
  await waitForLoginResult(page, expectedUrl, email);

  if (destination !== '/' && !page.url().includes(destination)) {
    await gotoAppPath(page, destination);
  }

  await page.waitForURL(new RegExp(destination.replace('/', '\\/')), { timeout: 10_000 });
  cachedSessions.set(email, await page.context().cookies(BASE_URL));
}

export async function loginAsAdmin(page: Page) {
  await loginWithCredentials(page, ADMIN_EMAIL, ADMIN_PASSWORD, '/admin', /\/($|admin)/);
}

export async function loginAsCustomer(page: Page) {
  await loginWithCredentials(page, CUSTOMER_EMAIL, CUSTOMER_PASSWORD, '/', /\/$/);
}

export async function loginAsStaff(page: Page, email: string, destination = '/admin') {
  await loginWithCredentials(page, email, STAFF_PASSWORD, destination, /\/($|admin)/);
}

export async function loginAsFinanceViewer(page: Page) {
  await loginAsStaff(page, FINANCE_EMAIL);
}

export async function loginAsContentManager(page: Page) {
  await loginAsStaff(page, CONTENT_MANAGER_EMAIL);
}

export async function logout(page: Page) {
  await gotoAppPath(page, '/admin');
  await page.getByRole('button', { name: /admin menu/i }).click();
  await page.getByRole('menuitem', { name: /log out/i }).click();
  await page.waitForURL('/login', { timeout: 10_000 });
  cachedSessions.clear();
}

export async function clearAdminCookies(context: BrowserContext) {
  await context.clearCookies();
  cachedSessions.clear();
}

export {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  CONTENT_MANAGER_EMAIL,
  CUSTOMER_EMAIL,
  CUSTOMER_PASSWORD,
  FINANCE_EMAIL,
  STAFF_PASSWORD,
};
