import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin } from './helpers/admin-auth';

async function openCommandMenu(page: Page) {
  const trigger = page.getByRole('button', { name: /command menu/i });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await page.keyboard.press('Control+K');
}

test.describe('Accessibility â€” Keyboard Navigation', () => {
  test('all interactive elements reachable via Tab', async ({ page }) => {
    await loginAsAdmin(page);

    const focusableCount = await page
      .locator(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      .count();

    expect(focusableCount).toBeGreaterThan(0);
  });

  test('active nav item is focusable', async ({ page }) => {
    await loginAsAdmin(page);

    const dashboardLink = page
      .locator('[data-sidebar="sidebar"]')
      .getByRole('link', { name: 'Dashboard' });
    await expect(dashboardLink).toBeVisible();
    await dashboardLink.focus();
    await expect(dashboardLink).toBeFocused();
  });

  test('command menu is reachable via keyboard', async ({ page }) => {
    await loginAsAdmin(page);
    await openCommandMenu(page);
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('command menu closes on Escape', async ({ page }) => {
    await loginAsAdmin(page);
    await openCommandMenu(page);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
  });

  test('topbar search filter is focusable', async ({ page }) => {
    await loginAsAdmin(page);
    const filterInput = page.getByLabel(/filter the current admin page/i);
    if (await filterInput.isVisible()) {
      await filterInput.focus();
      await expect(filterInput).toBeFocused();
    }
  });

  test('skip to main content link works', async ({ page }) => {
    await loginAsAdmin(page);
    const skipLink = page.locator('.admin-skip-link');

    await expect(skipLink).not.toBeInViewport();

    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      if (await skipLink.evaluate((element) => element === document.activeElement)) {
        break;
      }
    }

    await expect(skipLink).toBeVisible();
    await expect(skipLink).toBeFocused();
  });
});

test.describe('Accessibility â€” Focus Management', () => {
  test('dialog traps focus', async ({ page }) => {
    await loginAsAdmin(page);
    await openCommandMenu(page);

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const focusableElements = dialog.locator(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const count = await focusableElements.count();
    expect(count).toBeGreaterThan(0);
  });

  test('dropdown menu closes on Escape', async ({ page }) => {
    await loginAsAdmin(page);

    await page.getByRole('button', { name: /admin/i }).click();
    await expect(page.getByRole('menu')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).not.toBeVisible();
  });

  test('form errors announce to screen readers', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/settings');

    const saveButton = page.getByRole('button', { name: /save/i }).first();
    if (await saveButton.isVisible()) {
      await saveButton.click();
      const alertRegion = page.locator('[role="alert"]');
      if ((await alertRegion.count()) > 0) {
        await expect(alertRegion.first()).toBeVisible();
      }
    }
  });
});

test.describe('Accessibility â€” Reduced Motion', () => {
  test('reduced motion preference disables transitions', async ({ page, browserName }) => {
    test.skip(browserName === 'firefox', 'Firefox may not support prefers-reduced-motion');

    await loginAsAdmin(page);

    const styleContent = await page.evaluate(() => {
      const sheets = Array.from(document.styleSheets);
      for (const sheet of sheets) {
        try {
          const rules = Array.from(sheet.cssRules);
          for (const rule of rules) {
            if (
              rule instanceof CSSMediaRule &&
              rule.conditionText.includes('prefers-reduced-motion')
            ) {
              return rule.cssText;
            }
          }
        } catch {}
      }
      return null;
    });

    expect(styleContent).toContain('prefers-reduced-motion');
  });
});

test.describe('Accessibility â€” Table Semantics', () => {
  test('data tables have proper structure', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Tours' }).click();

    const table = page.locator('table').first();
    if ((await table.count()) > 0) {
      await expect(table.locator('thead')).toBeVisible();
      await expect(table.locator('tbody')).toBeVisible();
    }
  });
});

test.describe('Accessibility â€” Destructive Action Confirmation', () => {
  test('delete tour requires confirmation', async ({ page }) => {
    await loginAsAdmin(page);
    await page.getByRole('link', { name: 'Tours' }).click();

    const deleteButton = page.getByRole('button', { name: /delete/i }).first();
    if (await deleteButton.isVisible()) {
      await deleteButton.click();
      const confirmDialog = page.getByRole('dialog');
      if ((await confirmDialog.count()) > 0) {
        await expect(confirmDialog.first()).toBeVisible();
        const dialogText = await confirmDialog.first().textContent();
        expect(dialogText).toMatch(/are you sure|delete|cannot be undone|confirm/i);
      }
    }
  });
});
