import 'dotenv/config';

import { type Page, type BrowserContext } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@sealandtrip.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'sealandadmin123!';
const CUSTOMER_EMAIL = process.env.E2E_CUSTOMER_EMAIL || 'customer@sealandtrip.com';
const CUSTOMER_PASSWORD = process.env.E2E_CUSTOMER_PASSWORD || 'sealandcustomer123!';
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';

let cachedAdminCookies: Awaited<BrowserContext['cookies']> | null = null;
let cachedCustomerCookies: Awaited<BrowserContext['cookies']> | null = null;

async function submitLoginForm(page: Page, email: string, password: string) {
  await page.goto('/login');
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

async function restoreCachedSession(
  page: Page,
  cookies: Awaited<BrowserContext['cookies']> | null,
  destination: string
) {
  if (!cookies?.length) return false;

  await page.context().addCookies(cookies);
  await page.goto(destination);

  return !/\/login/.test(page.url());
}

export async function loginAsAdmin(page: Page) {
  if (await restoreCachedSession(page, cachedAdminCookies, '/admin')) {
    await page.waitForURL(/\/admin/, { timeout: 10_000 });
    return;
  }

  await submitLoginForm(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await waitForLoginResult(page, /\/($|admin)/, ADMIN_EMAIL);
  if (!/\/admin/.test(page.url())) {
    await page.goto('/admin');
  }
  await page.waitForURL(/\/admin/, { timeout: 10_000 });
  cachedAdminCookies = await page.context().cookies(BASE_URL);
}

export async function loginAsCustomer(page: Page) {
  if (await restoreCachedSession(page, cachedCustomerCookies, '/')) {
    return;
  }

  await submitLoginForm(page, CUSTOMER_EMAIL, CUSTOMER_PASSWORD);
  await waitForLoginResult(page, /\/$/, CUSTOMER_EMAIL);
  cachedCustomerCookies = await page.context().cookies(BASE_URL);
}

export async function logout(page: Page) {
  await page.goto('/admin');
  await page.getByRole('button', { name: /admin menu/i }).click();
  await page.getByRole('menuitem', { name: /log out/i }).click();
  await page.waitForURL('/login', { timeout: 10_000 });
  cachedAdminCookies = null;
  cachedCustomerCookies = null;
}

export async function clearAdminCookies(context: BrowserContext) {
  await context.clearCookies();
  cachedAdminCookies = null;
}

export { ADMIN_EMAIL, ADMIN_PASSWORD, CUSTOMER_EMAIL, CUSTOMER_PASSWORD };
