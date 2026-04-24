// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';

import { DashboardNeedsAttention } from './dashboard-needs-attention';

describe('DashboardNeedsAttention', () => {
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

  it('shows only active queue cards without duplicating the total count', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <DashboardNeedsAttention
          items={[
            {
              id: 'booking-issues',
              label: 'Booking issues',
              count: 3,
              severity: 'blocker',
              href: '/bookings?issueState=actionable',
              detail: 'Records requiring operator action',
            },
            {
              id: 'homepage-drafts',
              label: 'Unpublished homepage',
              count: 0,
              severity: 'info',
              href: '/homepage',
            },
          ]}
        />
      );
    });

    const links = [...container.querySelectorAll('a.ds-attention-card')];

    expect(container.textContent).not.toContain('3 items');
    expect(links).toHaveLength(1);
    expect(container.textContent).toContain('Booking issues');
    expect(container.textContent).toContain('Open queue');
    expect(container.textContent).not.toContain('Unpublished homepage');
  });
});
