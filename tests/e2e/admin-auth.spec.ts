import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin, loginAsCustomer, logout } from './helpers/admin-auth';

async function openCommandMenu(page: Page) {
  const trigger = page.getByRole('button', { name: /command menu/i });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog')).toBeVisible();
}

test.describe('Admin Authentication', () => {
  test('admin login succeeds and redirects to dashboard', async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
  });

  test('non-admin user is blocked from admin routes', async ({ page }) => {
    await loginAsCustomer(page);
    await page.goto('/admin');
    await expect(page).not.toHaveURL(/\/admin/);
  });

  test('unauthenticated user is redirected to login', async ({ page }) => {
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/login/);
  });

  test('logout works and redirects to login', async ({ page }) => {
    await loginAsAdmin(page);
    await logout(page);
    await expect(page).toHaveURL(/\/login/);
  });

  test('admin sidebar navigation works', async ({ page }) => {
    await loginAsAdmin(page);
    const sidebar = page.locator('[data-sidebar="sidebar"]');

    const navLinks = [
      { name: 'Dashboard', url: /\/admin$/ },
      { name: 'Homepage', url: /\/admin\/homepage/ },
      { name: 'Tours', url: /\/admin\/tours$/ },
      { name: 'Bookings', url: /\/admin\/bookings$/ },
      { name: 'Reviews', url: /\/admin\/reviews$/ },
      { name: 'Messages', url: /\/admin\/messages$/ },
      { name: 'Users', url: /\/admin\/users$/ },
      { name: 'Roles & Permissions', url: /\/admin\/roles$/ },
      { name: 'Settings', url: /\/admin\/settings$/ },
      { name: 'Audit', url: /\/admin\/audit$/ },
      { name: 'Jobs', url: /\/admin\/jobs$/ },
      { name: 'Feature Flags', url: /\/admin\/feature-flags$/ },
    ];

    for (const link of navLinks) {
      await sidebar.getByRole('link', { name: link.name }).click();
      await expect(page).toHaveURL(link.url);
    }
  });

  test('command menu opens with Ctrl+K', async ({ page }) => {
    await loginAsAdmin(page);
    await openCommandMenu(page);
    await expect(page.getByPlaceholder(/search/i)).toBeVisible();
  });

  test('command menu can navigate to Tours', async ({ page }) => {
    await loginAsAdmin(page);
    await openCommandMenu(page);
    await page.getByPlaceholder(/search/i).fill('tours');
    await page.getByRole('option', { name: /tour inventory/i }).click();
    await expect(page).toHaveURL(/\/admin\/tours$/);
  });
});

test.describe('Admin Shell', () => {
  test('topbar shows breadcrumbs', async ({ page }) => {
    await loginAsAdmin(page);
    await page.locator('[data-sidebar="sidebar"]').getByRole('link', { name: 'Tours' }).click();
    await expect(page.getByRole('navigation', { name: /breadcrumb/i })).toBeVisible();
  });

  test('admin shell prevents horizontal overflow', async ({ page }) => {
    await loginAsAdmin(page);
    const body = page.locator('body');
    const scrollWidth = await body.evaluate((el) => el.scrollWidth);
    const clientWidth = await body.evaluate((el) => el.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('quick create buttons appear for authorized roles', async ({ page }) => {
    await loginAsAdmin(page);
    const quickCreateGroup = page.getByRole('group', { name: /quick create/i });
    await expect(quickCreateGroup).toBeVisible();
    await expect(quickCreateGroup.getByRole('link', { name: /new tour/i })).toBeVisible();
    await expect(quickCreateGroup.getByRole('link', { name: /new post/i })).toBeVisible();
  });

  test('topbar shows notifications trigger', async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByRole('button', { name: /open notifications/i })).toBeVisible();
  });
});
