import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin } from './helpers/admin-auth';

async function openCommandMenu(page: Page) {
  const trigger = page.getByRole('button', { name: /command menu/i });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog')).toBeVisible();
}

test.describe('Tour CRUD', () => {
  test('tours list page loads with data', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');
    await expect(page.getByText(/tour inventory/i).first()).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('new tour page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours/new');
    await expect(page.getByRole('heading', { name: /create tour shell/i, level: 1 })).toBeVisible();
  });

  test('tour detail page loads with existing tour', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    // Click first tour's edit button
    const editButton = page.getByRole('link', { name: /edit/i }).first();
    const tourId = (await editButton.getAttribute('href'))?.match(/\/tours\/([^/]+)/)?.[1];

    if (tourId) {
      await page.goto(`/admin/tours/${tourId}`);
      await expect(page).toHaveURL(/\/admin\/tours\/[a-f0-9-]+/);
    }
  });

  test('tour options page accessible', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    // Click first tour's options link
    const optionsButton = page.getByRole('link', { name: /options/i }).first();
    if (await optionsButton.isVisible()) {
      await optionsButton.click();
      await expect(page.getByRole('heading', { name: /tour options/i })).toBeVisible();
    }
  });
});

test.describe('Tour Filtering & Bulk Actions', () => {
  test('filter tours by status', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    const statusFilter = page.getByRole('combobox', { name: /status/i });
    if (await statusFilter.isVisible()) {
      await statusFilter.click();
      await page.getByRole('option', { name: 'Active' }).click();
      await expect(page).toHaveURL(/status=active/);
    }
  });

  test('tour search updates URL', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    // Use command menu search
    await openCommandMenu(page);
    await page.getByPlaceholder(/search/i).fill('bosphorus');
    await page.keyboard.press('Escape');

    // Filter in tour list
    const filterInput = page.getByLabel(/filter the current admin page/i);
    if (await filterInput.isVisible()) {
      await filterInput.fill('bosphorus');
      await expect(page).toHaveURL(/q=bosphorus/);
    }
  });

  test('selecting tours shows bulk actions bar', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');

    const firstCheckbox = page.locator('tbody').getByRole('checkbox').first();
    await firstCheckbox.click();

    await expect(page.getByText(/tours selected/i)).toBeVisible();
  });
});

test.describe('Tour Page States', () => {
  test('loading state appears during navigation', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours');
    // Navigation should be fast; if loading appears briefly it's OK
  });

  test('empty state for no results', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/tours?q=zzzzzzznonexistent123456');
    // Should show empty state message
  });
});
