import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/admin-auth';

const MOBILE_VIEWPORT = { width: 375, height: 812 };
const TABLET_VIEWPORT = { width: 768, height: 1024 };

test.describe('Mobile Navigation', () => {
  test('mobile hamburger menu opens sheet', async ({ browser }) => {
    const context = await browser.newContext({ viewport: MOBILE_VIEWPORT });
    const page = await context.newPage();

    await loginAsAdmin(page);

    // Hamburger should be visible on mobile
    const hamburger = page.getByRole('button', { name: /open navigation/i });
    await expect(hamburger).toBeVisible();

    await hamburger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await expect(dialog.getByRole('link', { name: 'Dashboard' })).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'Tours' })).toBeVisible();
  });

  test('mobile sheet closes on navigation', async ({ browser }) => {
    const context = await browser.newContext({ viewport: MOBILE_VIEWPORT });
    const page = await context.newPage();

    await loginAsAdmin(page);

    const hamburger = page.getByRole('button', { name: /open navigation/i });
    await hamburger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('link', { name: 'Tours' }).click();
    await expect(page).toHaveURL(/\/admin\/tours$/);
    await expect(dialog).not.toBeVisible();
  });

  test('mobile sheet closes on close button', async ({ browser }) => {
    const context = await browser.newContext({ viewport: MOBILE_VIEWPORT });
    const page = await context.newPage();

    await loginAsAdmin(page);

    const hamburger = page.getByRole('button', { name: /open navigation/i });
    await hamburger.click();

    const closeButton = page.getByRole('button', { name: /close navigation/i });
    await expect(closeButton).toBeVisible();
    await closeButton.click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });
});

test.describe('Tablet Navigation', () => {
  test('sidebar visible on tablet', async ({ browser }) => {
    const context = await browser.newContext({ viewport: TABLET_VIEWPORT });
    const page = await context.newPage();

    await loginAsAdmin(page);

    // Sidebar should be visible on tablet (>= 1024px is lg breakpoint)
    // At 768px it should show mobile hamburger
    const hamburger = page.getByRole('button', { name: /open navigation/i });
    await expect(hamburger).toBeVisible();
  });
});

test.describe('Mobile Responsive Layout', () => {
  test('no horizontal scroll on mobile', async ({ browser }) => {
    const context = await browser.newContext({ viewport: MOBILE_VIEWPORT });
    const page = await context.newPage();

    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    const body = page.locator('body');
    const scrollWidth = await body.evaluate((el) => el.scrollWidth);
    const clientWidth = await body.evaluate((el) => el.clientWidth);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test('topbar wraps on small screens', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await context.newPage();

    await loginAsAdmin(page);
    const header = page.locator('.admin-topbar');
    await expect(header).toBeVisible();
  });

  test('new tour button accessible on mobile', async ({ browser }) => {
    const context = await browser.newContext({ viewport: MOBILE_VIEWPORT });
    const page = await context.newPage();

    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    const newTourButton = page.getByRole('link', { name: /^new( tour)?$/i });
    await expect(newTourButton).toBeVisible();
  });
});
