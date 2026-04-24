// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';

import { DashboardPendingTasks, type PendingTaskRow } from './dashboard-pending-tasks';

const TASKS: PendingTaskRow[] = [
  {
    id: 'bk-1',
    priority: 1,
    createdAt: '2026-04-24T08:00:00.000Z',
    title: 'Booking issue - SL-001',
    category: 'Booking issues',
    status: 'Payment review needed',
    owner: 'Booking Operations',
    context: 'Ada Morgan - direct',
    ageLabel: '10m ago',
    href: '/bookings/bk-1',
    severity: 'blocker',
  },
  {
    id: 'md-1',
    priority: 3,
    createdAt: '2026-04-24T07:00:00.000Z',
    title: 'Broken media - Boat tour',
    category: 'Broken media',
    status: 'Asset repair needed',
    owner: 'Media Manager',
    context: 'Hero image missing',
    ageLabel: '1h ago',
    href: '/tours/tour-1?section=media',
    severity: 'warning',
  },
  {
    id: 'dr-1',
    priority: 5,
    createdAt: '2026-04-23T10:00:00.000Z',
    title: 'Draft tour - Island route',
    category: 'Draft tours needing completion',
    status: '48% readiness',
    owner: 'Catalog Manager',
    context: '2 options',
    ageLabel: '1d ago',
    href: '/tours/tour-2',
    severity: 'info',
  },
];

describe('DashboardPendingTasks', () => {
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

  it('filters saved views and expands queue details', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<DashboardPendingTasks tasks={TASKS} />);
    });

    expect(container.textContent).toContain('Booking issue - SL-001');
    expect(container.textContent).toContain('Broken media - Boat tour');

    const brokenMediaView = [
      ...container.querySelectorAll<HTMLButtonElement>('.ds-queue-view-chip'),
    ].find((button) => button.textContent?.includes('Broken media'));
    expect(brokenMediaView).toBeTruthy();

    await act(async () => {
      brokenMediaView?.click();
    });

    expect(container.textContent).not.toContain('Booking issue - SL-001');
    expect(container.textContent).toContain('Broken media - Boat tour');

    const detailButton = container.querySelector<HTMLButtonElement>('.ds-queue-detail-btn');
    expect(detailButton).toBeTruthy();

    await act(async () => {
      detailButton?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });

    const expandedButton = container.querySelector<HTMLButtonElement>('.ds-queue-detail-btn');
    expect(expandedButton?.getAttribute('aria-expanded')).toBe('true');
    expect(container.textContent).toContain('Hero image missing');
  });
});
