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
        cache: 'no-store',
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
    const currentFeaturedTourIds =
      initialHomepage.data.draftSnapshot?.featuredTourIds ??
      initialHomepage.data.liveSnapshot?.featuredTourIds ??
      initialHomepage.data.draft?.featuredTours?.map((tour: { id: string }) => tour.id) ??
      [];

    let publishableFeaturedTourIds = currentFeaturedTourIds as string[];
    if (publishableFeaturedTourIds.length === 0) {
      const toursResponse = await apiRequest(page, '/api/admin/tours?limit=20&page=1');
      const availableTours = (toursResponse.data.tours ?? []) as Array<{
        id: string;
        status?: string | null;
      }>;
      const activeTour =
        availableTours.find((tour) => (tour.status ?? '').toLowerCase() === 'active') ??
        availableTours[0];

      expect(activeTour?.id).toBeTruthy();
      publishableFeaturedTourIds = [activeTour.id];

      const draftSeedResponse = await apiRequest(page, '/api/admin/homepage', {
        method: 'PUT',
        body: { featuredTourIds: publishableFeaturedTourIds },
      });
      expect(draftSeedResponse.status).toBe(200);
    }

    const baselinePublishResponse = await apiRequest(page, '/api/admin/homepage/publish', {
      method: 'POST',
    });
    expect(baselinePublishResponse.status).toBe(200);

    const baselineHomepage = await apiRequest(page, '/api/admin/homepage');
    const baselineLiveTitle =
      baselineHomepage.data.live?.hero?.title ?? baselineHomepage.data.hero?.title ?? '';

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
        live: baselineLiveTitle,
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
      .toBe(baselineLiveTitle);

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
      .toBe(baselineLiveTitle);
  });

  test('jobs center persists sync runs across reloads', async ({ page }) => {
    await loginAsAdmin(page);

    const before = await apiRequest(page, '/api/admin/jobs');
    const beforeTotal = before.data.counts?.total ?? before.data.runs?.length ?? 0;

    await page.goto('/admin/jobs');
    const syncRatesButton = page
      .getByRole('button', { name: /run sync exchange rates|retry sync exchange rates/i })
      .first();
    await syncRatesButton.scrollIntoViewIfNeeded();
    await syncRatesButton.click();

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
    await expect(page.getByRole('heading', { name: /operations cockpit/i })).toBeVisible();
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

    const stamp = Date.now();
    const key = `e2e-flag-${stamp}`;
    const name = `E2E Flag ${stamp}`;
    const nameInput = page.getByLabel(/name/i);
    const keyInput = page.getByLabel(/^key$/i);

    await nameInput.fill(name);
    await nameInput.blur();
    await keyInput.fill(key);
    await expect(keyInput).toHaveValue(key);
    const createResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/admin/feature-flags') &&
        response.request().method() === 'POST' &&
        response.status() === 201
    );
    await page.getByRole('button', { name: /create flag/i }).click();

    await expect(page.getByText(name).first()).toBeVisible();

    const createResponse = await createResponsePromise;
    const createdFlag = (await createResponse.json()) as {
      id: string;
      key: string;
      name: string;
      isActive: boolean;
    };

    expect(createdFlag.id).toBeTruthy();
    expect(createdFlag.key).toBe(key);
    expect(createdFlag.name).toBe(name);

    await expect
      .poll(async () => {
        const response = await apiRequest(page, `/api/admin/feature-flags?ts=${Date.now()}`);
        return Boolean(
          response.data.flags?.find(
            (flag: { id: string; key: string; name: string }) =>
              flag.id === createdFlag.id || flag.key === key || flag.name === name
          )
        );
      })
      .toBe(true);

    await apiRequest(page, `/api/admin/feature-flags/${createdFlag.id}`, {
      method: 'PATCH',
      body: { isActive: true },
    });

    await expect
      .poll(async () => {
        const response = await apiRequest(page, `/api/admin/feature-flags?ts=${Date.now()}`);
        return response.data.flags?.find((flag: { id: string }) => flag.id === createdFlag.id)
          ?.isActive;
      })
      .toBe(true);

    await apiRequest(page, `/api/admin/feature-flags/${createdFlag.id}`, { method: 'DELETE' });
  });

  test('audit logs can be filtered by target id for post history', async ({ page }) => {
    await loginAsAdmin(page);

    const slug = `e2e-audit-post-${Date.now()}`;
    const title = `E2E Audit Post ${Date.now()}`;
    const updatedMetaDescription = 'Audit history now stores before and after snapshots.';
    let postId = '';

    try {
      const createResponse = await apiRequest(page, '/api/posts', {
        method: 'POST',
        body: {
          title,
          slug,
          status: 'draft',
          categories: ['E2E'],
          content: [],
          metaDescription: 'Initial post metadata for audit coverage.',
        },
      });
      expect(createResponse.status).toBe(201);
      postId = String(createResponse.data.id ?? '');
      expect(postId).toBeTruthy();

      const updateResponse = await apiRequest(page, `/api/posts/${slug}`, {
        method: 'PUT',
        body: {
          metaDescription: updatedMetaDescription,
          ogImage: '/images/sealand-og-audit.jpg',
        },
      });
      expect(updateResponse.status).toBe(200);

      await expect
        .poll(async () => {
          const response = await apiRequest(
            page,
            `/api/admin/audit-logs?targetType=Post&targetId=${encodeURIComponent(postId)}`
          );
          const logs = response.data.data ?? [];
          const createLog = logs.find((log: { action: string }) => log.action === 'CREATE_POST');
          const updateLog = logs.find((log: { action: string }) => log.action === 'UPDATE_POST');

          return {
            hasCreateLog: Boolean(createLog),
            hasUpdateLog: Boolean(updateLog),
            createSlug: createLog?.metadata?.after?.slug ?? '',
            updatedMetaDescription: updateLog?.metadata?.after?.metaDescription ?? '',
          };
        })
        .toEqual({
          hasCreateLog: true,
          hasUpdateLog: true,
          createSlug: slug,
          updatedMetaDescription,
        });
    } finally {
      if (postId) {
        await apiRequest(page, `/api/posts/${slug}`, { method: 'DELETE' });
      }
    }
  });

  test('locations reject partial coordinates and accept complete map data', async ({ page }) => {
    await loginAsAdmin(page);

    const slug = `e2e-location-${Date.now()}`;
    let locationId = '';

    try {
      const invalidResponse = await apiRequest(page, '/api/locations', {
        method: 'POST',
        body: {
          name: `E2E Partial ${Date.now()}`,
          slug,
          country: 'Turkey',
          latitude: 41.0082,
        },
      });

      expect(invalidResponse.status).toBe(400);
      expect(String(invalidResponse.data.error ?? '')).toMatch(
        /latitude and longitude must be provided together/i
      );

      const validResponse = await apiRequest(page, '/api/locations', {
        method: 'POST',
        body: {
          name: `E2E Complete ${Date.now()}`,
          slug,
          country: 'Turkey',
          latitude: 41.0082,
          longitude: 28.9784,
          timezone: 'Europe/Istanbul',
        },
      });

      expect(validResponse.status).toBe(201);
      locationId = String(validResponse.data.id ?? '');
      expect(locationId).toBeTruthy();

      const locationsResponse = await apiRequest(page, '/api/locations');
      const createdLocation = (locationsResponse.data.locations ?? locationsResponse.data).find(
        (location: { id: string }) => location.id === locationId
      );

      expect(createdLocation?.timezone).toBe('Europe/Istanbul');
      expect(createdLocation?.latitude).toBe(41.0082);
      expect(createdLocation?.longitude).toBe(28.9784);
    } finally {
      if (locationId) {
        await apiRequest(page, `/api/locations/${locationId}`, { method: 'DELETE' });
      }
    }
  });
});
