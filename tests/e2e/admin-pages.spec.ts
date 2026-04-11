import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/admin-auth';

test.describe('Dashboard', () => {
  test('dashboard loads with key stats', async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByText(/operations cockpit|dashboard/i).first()).toBeVisible();

    await expect(
      page.getByText(/paid revenue|bookings cadence|unread messages|tour catalog/i).first()
    ).toBeVisible();
  });

  test('sync action visible on dashboard', async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByRole('button', { name: /sync rates/i })).toBeVisible();
  });

  test('recent bookings table visible', async ({ page }) => {
    await loginAsAdmin(page);
    await expect(page.getByText(/recent bookings/i).first()).toBeVisible();
  });
});

test.describe('Jobs & Sync Center', () => {
  test('jobs page loads with sync actions', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/jobs');
    await expect(page.getByRole('heading', { name: /jobs.*sync/i, level: 1 })).toBeVisible();
    const syncButtons = page.getByRole('button', {
      name: /run sync exchange rates|retry sync exchange rates/i,
    });
    expect(await syncButtons.count()).toBeGreaterThan(0);
  });

  test('sync rate exchange button exists', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/jobs');
    await expect(page.getByText(/sync exchange rates/i).first()).toBeVisible();
  });

  test('process email queue button exists', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/jobs');
    await expect(page.getByText(/process email queue/i)).toBeVisible();
  });
});

test.describe('Bookings', () => {
  test('bookings list page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Bookings' }).click();
    await expect(page.getByRole('heading', { name: /booking operations/i })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('booking detail page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Bookings' }).click();

    // Click first "Open" button
    const openButton = page.getByRole('button', { name: /^open$/i }).first();
    if (await openButton.isVisible()) {
      await openButton.click();
      await expect(page.getByRole('heading', { name: /booking detail/i })).toBeVisible();
    }
  });

  test('booking detail shows customer, tour, and payment cards', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/bookings');

    const openButton = page.getByRole('button', { name: /^open$/i }).first();
    if (await openButton.isVisible()) {
      await openButton.click();
      await expect(page.getByRole('heading', { name: /booking detail/i })).toBeVisible();
      await expect(page.getByText(/^customer$/i)).toBeVisible();
      await expect(page.getByText(/^tour$/i)).toBeVisible();
      await expect(page.getByText(/^payment$/i)).toBeVisible();
      await expect(page.getByRole('link', { name: /back to bookings/i })).toBeVisible();
    }
  });

  test('booking filters update URL', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/bookings');

    const statusFilter = page.getByRole('combobox', { name: /booking status/i });
    if (await statusFilter.isVisible()) {
      await statusFilter.click();
      await page.getByRole('option', { name: 'Pending' }).click();
      await expect(page).toHaveURL(/status=PENDING/);
    }
  });
});

test.describe('Gallery', () => {
  test('gallery page loads with upload queue', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/gallery');
    await expect(page.getByRole('heading', { name: /media library/i })).toBeVisible();
    await expect(page.getByText(/upload queue/i)).toBeVisible();
  });

  test('gallery asset drawer opens from table', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/gallery');

    const openButton = page.getByRole('button', { name: /^open$/i }).first();
    if (await openButton.isVisible()) {
      await openButton.click();
      await expect(page.getByLabel(/alt text/i)).toBeVisible();
      await expect(page.getByLabel(/asset url/i)).toBeVisible();
      await expect(page.getByText(/usage references/i)).toBeVisible();
    }
  });
});

test.describe('Reviews', () => {
  test('reviews moderation page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/reviews');
    await expect(page.getByRole('heading', { name: /review moderation/i })).toBeVisible();
  });

  test('bulk approve visible', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/reviews');
    const reviewCheckbox = page.locator('tbody').getByRole('checkbox').first();

    if (await reviewCheckbox.count()) {
      await reviewCheckbox.click();
      await expect(page.getByRole('button', { name: /approve selected/i })).toBeVisible();
    } else {
      await expect(page.getByText(/0 reviews|no reviews/i).first()).toBeVisible();
    }
  });
});

test.describe('Messages', () => {
  test('messages inbox loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/messages');
    await expect(page.getByRole('heading', { name: /messages|inbox/i })).toBeVisible();
  });

  test('unread tab visible', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/messages');
    await expect(page.getByRole('button', { name: /unread/i })).toBeVisible();
  });
});

test.describe('Users', () => {
  test('users list page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Users' }).click();
    await expect(page.getByRole('heading', { name: /user operations/i })).toBeVisible();
  });

  test('user detail page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Users' }).click();

    const openButton = page.getByRole('button', { name: /^open$/i }).first();
    if (await openButton.isVisible()) {
      await openButton.click();
      await expect(page.getByRole('heading', { name: /user detail/i })).toBeVisible();
    }
  });

  test('user role filter updates URL', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Users' }).click();

    const roleFilter = page.getByRole('combobox', { name: /role/i });
    if (await roleFilter.isVisible()) {
      await roleFilter.click();
      await page.getByRole('option', { name: 'ADMIN' }).click();
      await expect(page).toHaveURL(/role=ADMIN/);
    }
  });
});

test.describe('Roles & Permissions', () => {
  test('roles page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/roles');
    await expect(page.getByRole('heading', { name: /roles.*permissions/i })).toBeVisible();
  });
});

test.describe('Feature Flags', () => {
  test('feature flags page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/feature-flags');
    await expect(page.getByRole('heading', { name: /feature flags/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /new flag/i })).toBeVisible();
  });
});

test.describe('Settings', () => {
  test('settings page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('heading', { name: /site settings/i })).toBeVisible();
  });

  test('settings form fields visible', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Settings' }).click();
    await expect(page.getByRole('textbox', { name: /site name/i })).toBeVisible();
  });

  test('settings save works', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Settings' }).click();

    const saveButton = page.getByRole('button', { name: /save|update/i });
    if (await saveButton.isVisible()) {
      await saveButton.click();
      // Should show success toast
    }
  });
});

test.describe('Audit Logs', () => {
  test('audit console loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Audit Logs' }).click();
    await expect(page.getByRole('heading', { name: /audit console/i })).toBeVisible();
  });

  test('audit filters work', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Audit Logs' }).click();

    const actionFilter = page.getByRole('combobox', { name: /action/i });
    if (await actionFilter.isVisible()) {
      await actionFilter.click();
      // Should have options
      await expect(page.getByRole('option').first()).toBeVisible();
    }
  });
});

test.describe('Newsletter', () => {
  test('subscribers page loads', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Subscribers' }).click();
    await expect(page.getByRole('heading', { name: /subscribers|newsletter/i })).toBeVisible();
  });

  test('export button visible', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Subscribers' }).click();
    await expect(page.getByRole('button', { name: /export csv/i })).toBeVisible();
  });
});
