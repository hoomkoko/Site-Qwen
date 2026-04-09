import { test, expect, type Page } from '@playwright/test';
import { loginAsAdmin } from './helpers/admin-auth';

async function apiRequest(
  page: Page,
  url: string,
  options?: { method?: string; body?: Record<string, unknown> }
) {
  return page.evaluate(
    async ({ targetUrl, requestOptions }) => {
      const csrfToken = document.cookie.match(/(?:^|;\s*)csrf_token=([^;]*)/)?.[1] ?? undefined;

      const response = await fetch(targetUrl, {
        method: requestOptions.method ?? 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
        },
        credentials: 'include',
        body: requestOptions.body ? JSON.stringify(requestOptions.body) : undefined,
      });

      const data = await response.json();
      return { status: response.status, data };
    },
    {
      targetUrl: url,
      requestOptions: options ?? {},
    }
  );
}

test.describe('Admin Workflows', () => {
  test('settings changes persist and appear in audit history', async ({ page }) => {
    await loginAsAdmin(page);

    const initialSettings = await apiRequest(page, '/api/admin/settings');
    const originalSiteName = String(initialSettings.data.settings?.site_name ?? 'SeaLand Trip');
    const updatedSiteName = `SeaLand Trip E2E ${Date.now()}`;

    try {
      const patchResponse = await apiRequest(page, '/api/admin/settings', {
        method: 'PATCH',
        body: { site_name: updatedSiteName },
      });
      expect(patchResponse.status).toBe(200);

      await expect
        .poll(async () => {
          const response = await apiRequest(page, '/api/admin/settings');
          return response.data.settings?.site_name ?? '';
        })
        .toBe(updatedSiteName);

      await page.goto('/admin/settings');
      await expect(page.getByRole('textbox', { name: /site name/i })).toHaveValue(updatedSiteName);

      await expect
        .poll(async () => {
          const response = await apiRequest(
            page,
            '/api/admin/audit-logs?action=UPDATE_SETTINGS&targetType=SiteSetting'
          );
          const latestLog = response.data.data?.[0];
          return latestLog?.metadata?.after?.site_name ?? '';
        })
        .toBe(updatedSiteName);
    } finally {
      await apiRequest(page, '/api/admin/settings', {
        method: 'PATCH',
        body: { site_name: originalSiteName },
      });
    }
  });

  test('homepage supports draft save, publish, preview, and rollback', async ({ page }) => {
    await loginAsAdmin(page);

    const initialHomepage = await apiRequest(page, '/api/admin/homepage');
    const initialLiveTitle =
      initialHomepage.data.live?.hero?.title ?? initialHomepage.data.hero?.title ?? '';

    await apiRequest(page, '/api/admin/homepage/publish', { method: 'POST' });

    await page.goto('/admin/homepage');

    const draftTitle = `E2E Homepage ${Date.now()}`;
    await page.getByLabel(/hero title/i).fill(draftTitle);
    await page
      .getByRole('button', { name: /save draft/i })
      .first()
      .click();

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/homepage');
        return {
          draft: response.data.draft?.hero?.title ?? response.data.hero?.title ?? '',
          live: response.data.live?.hero?.title ?? response.data.hero?.title ?? '',
        };
      })
      .toEqual({
        draft: draftTitle,
        live: initialLiveTitle,
      });

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/homepage/preview?state=draft');
        return response.data.homepage?.hero?.title ?? '';
      })
      .toBe(draftTitle);

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/homepage/preview?state=live');
        return response.data.homepage?.hero?.title ?? '';
      })
      .toBe(initialLiveTitle);

    await page
      .getByRole('button', { name: /publish homepage/i })
      .first()
      .click();

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/homepage');
        return response.data.live?.hero?.title ?? response.data.hero?.title ?? '';
      })
      .toBe(draftTitle);

    const publishedHomepage = await apiRequest(page, '/api/admin/homepage');
    const rollbackTarget = publishedHomepage.data.versions?.[1];
    expect(rollbackTarget?.id).toBeTruthy();

    const rollbackResponse = await apiRequest(page, '/api/admin/homepage/rollback', {
      method: 'POST',
      body: { versionId: rollbackTarget.id },
    });
    expect(rollbackResponse.status).toBe(200);

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/homepage');
        return response.data.live?.hero?.title ?? response.data.hero?.title ?? '';
      })
      .toBe(initialLiveTitle);
  });

  test('jobs center persists sync runs across reloads', async ({ page }) => {
    await loginAsAdmin(page);

    const before = await apiRequest(page, '/api/admin/jobs');
    const beforeTotal = before.data.counts?.total ?? before.data.runs?.length ?? 0;

    await page.goto('/admin/jobs');
    await page
      .getByRole('button', { name: /run now|retry/i })
      .first()
      .click();

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/jobs');
        return response.data.counts?.total ?? response.data.runs?.length ?? 0;
      })
      .toBeGreaterThan(beforeTotal);

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/jobs');
        return response.data.latestByJobKey?.['sync-rates']?.status ?? 'UNKNOWN';
      })
      .toBe('COMPLETED');

    await page.reload();

    const afterReload = await apiRequest(page, '/api/admin/jobs');
    expect(afterReload.data.counts?.total ?? afterReload.data.runs?.length ?? 0).toBeGreaterThan(
      beforeTotal
    );
    expect(afterReload.data.latestByJobKey?.['sync-rates']?.completedAt).toBeTruthy();
  });

  test('admin cannot remove their own admin access', async ({ page }) => {
    await loginAsAdmin(page);

    const me = await apiRequest(page, '/api/auth/me');
    const userId = me.data.user?.id as string;
    expect(userId).toBeTruthy();

    const response = await apiRequest(page, `/api/admin/users/${userId}`, {
      method: 'PATCH',
      body: { role: 'CUSTOMER' },
    });

    expect(response.status).toBe(400);
    expect(String(response.data.error ?? '')).toMatch(/cannot remove your own admin access/i);

    const meAfter = await apiRequest(page, '/api/auth/me');
    expect(meAfter.data.user?.role).not.toBe('CUSTOMER');

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: /dashboard/i })).toBeVisible();
  });

  test('blog draft can be previewed before publish and fetched publicly after publish', async ({
    page,
  }) => {
    await loginAsAdmin(page);

    const slug = `e2e-post-${Date.now()}`;
    const title = `E2E Post ${Date.now()}`;

    try {
      const createResponse = await apiRequest(page, '/api/posts', {
        method: 'POST',
        body: {
          title,
          slug,
          status: 'draft',
          categories: ['E2E'],
          content: [],
          metaDescription: 'E2E validation post',
        },
      });
      expect(createResponse.status).toBe(201);

      const publicDraftResponse = await apiRequest(page, `/api/posts/${slug}`);
      expect(publicDraftResponse.status).toBe(404);

      const previewResponse = await apiRequest(page, `/api/posts/${slug}?preview=1`);
      expect(previewResponse.status).toBe(200);
      expect(previewResponse.data.title).toBe(title);

      const publishResponse = await apiRequest(page, `/api/posts/${slug}`, {
        method: 'PUT',
        body: { status: 'published' },
      });
      expect(publishResponse.status).toBe(200);

      await expect
        .poll(async () => {
          const response = await apiRequest(page, `/api/posts/${slug}`);
          return response.status;
        })
        .toBe(200);

      await page.goto(`/blog/${slug}`);
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
    } finally {
      await apiRequest(page, `/api/posts/${slug}`, { method: 'DELETE' });
    }
  });

  test('feature flags can be created and toggled from admin', async ({ page }) => {
    await loginAsAdmin(page);
    await page.goto('/admin/feature-flags');

    const key = `e2e-flag-${Date.now()}`;
    const name = `E2E Flag ${Date.now()}`;

    await page.getByLabel(/name/i).fill(name);
    await page.getByLabel(/^key$/i).fill(key);
    await page.getByRole('button', { name: /create flag/i }).click();

    await expect(page.getByText(name).first()).toBeVisible();

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/feature-flags');
        return Boolean(response.data.flags?.find((flag: { key: string }) => flag.key === key));
      })
      .toBe(true);

    const listResponse = await apiRequest(page, '/api/admin/feature-flags');
    const createdFlag = listResponse.data.flags?.find((flag: { key: string }) => flag.key === key);
    expect(createdFlag?.id).toBeTruthy();

    await apiRequest(page, `/api/admin/feature-flags/${createdFlag.id}`, {
      method: 'PATCH',
      body: { isActive: true },
    });

    await expect
      .poll(async () => {
        const response = await apiRequest(page, '/api/admin/feature-flags');
        return response.data.flags?.find((flag: { id: string }) => flag.id === createdFlag.id)
          ?.isActive;
      })
      .toBe(true);

    await apiRequest(page, `/api/admin/feature-flags/${createdFlag.id}`, { method: 'DELETE' });
  });
});
