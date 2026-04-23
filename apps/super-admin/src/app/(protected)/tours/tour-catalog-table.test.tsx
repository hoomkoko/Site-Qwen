// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { SuperAdminTourRecord } from '@/lib/super-admin-data';

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock('@/app/(protected)/tours/actions', () => ({
  updateTourInlineFieldAction: vi.fn(async () => ({ status: 'ok' })),
  updateTourQuickAction: vi.fn(async () => ({ status: 'ok' })),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

vi.mock('@/components/ui', () => ({
  AlertDialog: () => null,
  EmptyState: ({ title, description }: { title: string; description: string }) => (
    <div>
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
  ),
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  Drawer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerFact: ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  ),
  DrawerFactGrid: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DrawerSection: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
}));

import { TourCatalogTable } from './tour-catalog-table';

const SAMPLE_TOUR: SuperAdminTourRecord = {
  id: 'tour-1',
  title: 'Bosphorus Sunset Cruise',
  catalogStatus: 'active',
  isTrashed: false,
  city: 'Istanbul',
  category: 'Cruise',
  updatedAt: '2026-04-22T10:00:00.000Z',
  updatedLabel: '22 Apr, 10:00',
  optionsCount: 2,
  lifecycle: 'published',
  readinessScore: 91,
  priceBand: 'TRY 2,000',
  priceBandMode: 'single',
  priceBandStale: false,
  statusLabel: 'Active',
  publishStatus: 'Published',
  channelMappingStatus: 'Ready',
  ownerLabel: 'Catalog Manager',
  bookingsCount: 18,
  wishlistCount: 4,
  nextAction: 'Review weekend availability.',
  highlights: ['Sunset', 'Dinner'],
  readiness: [
    { label: 'Copy', state: 'ready' },
    { label: 'Pricing', state: 'ready' },
    { label: 'Media', state: 'ready' },
    { label: 'QA', state: 'watch' },
  ],
  missingIndicators: [],
  hasScheduledRelease: false,
  hasUnpublishedChanges: false,
  visibility: 'visible',
  mediaHealth: 'healthy',
  mediaHealthHint: 'All media healthy',
  badges: ['Best seller'],
  netRevenue: 'TRY 36,000',
  lastPublishedDate: '2026-04-20T08:00:00.000Z',
  lastPublishedLabel: '20 Apr',
};

describe('TourCatalogTable row actions', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    pushMock.mockReset();
    refreshMock.mockReset();

    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    root = null;
    container = null;
  });

  it('opens the row action menu without triggering row navigation', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<TourCatalogTable tours={[SAMPLE_TOUR]} batchFormId="tour-batch-form" />);
    });

    const trigger = container.querySelector(
      'button[aria-label="Tour actions"]'
    ) as HTMLButtonElement | null;

    expect(trigger).toBeInstanceOf(HTMLButtonElement);

    await act(async () => {
      trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(pushMock).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('Open Tour Studio');
    expect(document.body.textContent).toContain('Duplicate');
    expect(document.body.querySelector('.row-action-popover form')).toBeNull();

    await act(async () => {
      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    });

    expect(document.body.textContent).not.toContain('Open Tour Studio');
  });
});
