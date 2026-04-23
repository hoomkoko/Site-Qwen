import { expect, test } from '@playwright/test';

import {
  hasSuperAdminCredentials,
  loginAsSuperAdmin,
  missingCredentialsMessage,
} from './helpers/super-admin-auth';

const PRIMARY_SURFACES = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Tours', path: '/tours' },
  { label: 'Homepage', path: '/homepage' },
  { label: 'Media', path: '/media' },
  { label: 'Taxonomy', path: '/taxonomy' },
  { label: 'Bookings', path: '/bookings' },
  { label: 'Reporting', path: '/reporting' },
  { label: 'Users & Access', path: '/users-access' },
  { label: 'Reviews', path: '/reviews' },
  { label: 'Settings', path: '/settings' },
] as const;

test.describe('Super-admin surface smoke', () => {
  for (const surface of PRIMARY_SURFACES) {
    test(`${surface.label} loads`, async ({ page }) => {
      test.skip(!hasSuperAdminCredentials, missingCredentialsMessage);

      await loginAsSuperAdmin(page);
      await page.goto(surface.path);

      await expect(page).toHaveURL(new RegExp(surface.path.replace('/', '\\/')));
      await expect(page.locator('main h1').first()).toBeVisible();
    });
  }

  test('settings exposes all phase 4 tabs', async ({ page }) => {
    test.skip(!hasSuperAdminCredentials, missingCredentialsMessage);

    await loginAsSuperAdmin(page);
    await page.goto('/settings?tab=workspace');

    await expect(page.getByRole('tab', { name: /workspace/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /branding/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /integrations/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /feature flags/i })).toBeVisible();
    await expect(page.getByRole('tab', { name: /notifications/i })).toBeVisible();
    await expect(page.locator('.ui-tab-list').first()).toHaveCSS('display', /flex/);
    await expect(page.getByRole('tab', { name: /workspace/i })).toHaveCSS(
      'border-top-style',
      'solid'
    );
    await expect(page.locator('.sa-settings-input').first()).toHaveCSS('border-radius', '8px');
    await expect(page.locator('.sa-settings-field-meta').first()).toHaveCSS('display', 'flex');

    await page.getByRole('tab', { name: /feature flags/i }).click();
    await expect(page).toHaveURL(/tab=feature-flags/);
    await expect(page.getByText(/flag registry/i)).toBeVisible();
  });
});
