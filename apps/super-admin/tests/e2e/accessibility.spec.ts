import { expect, test, type Page } from '@playwright/test';
import axe from 'axe-core';

import {
  hasSuperAdminCredentials,
  loginAsSuperAdmin,
  missingCredentialsMessage,
} from './helpers/super-admin-auth';

const ACCESSIBILITY_SURFACES = [
  '/dashboard',
  '/tours',
  '/homepage',
  '/media',
  '/taxonomy',
  '/bookings',
  '/reporting',
  '/users-access',
  '/reviews',
  '/settings',
] as const;

async function injectAxe(page: Page) {
  await page.addScriptTag({ content: axe.source });
}

async function collectSeriousViolations(page: Page) {
  return page.evaluate(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const results = await (window as any).axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa'],
      },
    });

    return results.violations
      .filter((violation: { impact: string | null }) =>
        ['serious', 'critical'].includes(violation.impact ?? '')
      )
      .map(
        (violation: {
          id: string;
          impact: string | null;
          description: string;
          nodes: Array<{ target: string[] }>;
        }) => ({
          id: violation.id,
          impact: violation.impact,
          description: violation.description,
          targets: violation.nodes.map((node) => node.target.join(' ')),
        })
      );
  });
}

test.describe('Super-admin accessibility', () => {
  test('primary routes have no serious or critical axe violations', async ({ page }) => {
    test.skip(!hasSuperAdminCredentials, missingCredentialsMessage);

    await loginAsSuperAdmin(page);

    for (const route of ACCESSIBILITY_SURFACES) {
      await page.goto(route);
      await injectAxe(page);
      const violations = await collectSeriousViolations(page);
      expect(violations, `${route} has serious accessibility violations`).toEqual([]);
    }
  });

  test('keyboard-only navigation reaches primary shell actions', async ({ page }) => {
    test.skip(!hasSuperAdminCredentials, missingCredentialsMessage);

    await loginAsSuperAdmin(page);

    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-to-content')).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();

    await page.keyboard.press('Control+K');
    await expect(page.getByRole('dialog', { name: /command menu/i })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: /command menu/i })).not.toBeVisible();

    await page.goto('/settings?tab=workspace');
    const workspaceTab = page.getByRole('tab', { name: /workspace/i });
    const brandingTab = page.getByRole('tab', { name: /branding/i });

    await workspaceTab.focus();
    await expect(workspaceTab).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(brandingTab).toBeFocused();
  });
});
