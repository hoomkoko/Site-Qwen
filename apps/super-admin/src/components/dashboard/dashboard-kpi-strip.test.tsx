// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';

import { DashboardKpiStrip } from './dashboard-kpi-strip';

describe('DashboardKpiStrip', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    root = null;
    container = null;
  });

  it('renders linked KPI cards with delta and support copy', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <DashboardKpiStrip
          cards={[
            {
              key: 'revenue',
              label: 'Net revenue',
              value: '₺12,400',
              delta: '+18% vs previous period',
              detail: 'Net revenue after cancellation',
              href: '/reporting',
              tone: 'success',
            },
          ]}
        />
      );
    });

    const link = container.querySelector('a.ds-kpi-card');

    expect(link?.getAttribute('href')).toBe('/reporting');
    expect(container.textContent).toContain('Net revenue');
    expect(container.textContent).toContain('₺12,400');
    expect(container.textContent).toContain('+18% vs previous period');
    expect(container.textContent).toContain('Net revenue after cancellation');
  });
});
