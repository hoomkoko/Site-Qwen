import { expect, type Page } from '@playwright/test';

const email = process.env.SUPER_ADMIN_SMOKE_EMAIL || process.env.PLAYWRIGHT_SUPER_ADMIN_EMAIL || '';
const password =
  process.env.SUPER_ADMIN_SMOKE_PASSWORD || process.env.PLAYWRIGHT_SUPER_ADMIN_PASSWORD || '';

export const hasSuperAdminCredentials = Boolean(email && password);
export const missingCredentialsMessage =
  'Set SUPER_ADMIN_SMOKE_EMAIL and SUPER_ADMIN_SMOKE_PASSWORD to run authenticated super-admin smoke tests.';

export async function loginAsSuperAdmin(page: Page) {
  await page.goto('/login');

  if (!page.url().includes('/login')) {
    return;
  }

  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole('button', { name: /continue to control shell/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('main h1').first()).toBeVisible();
}
