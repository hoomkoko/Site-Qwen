// @vitest-environment jsdom

import { act } from 'react';
import type React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NewProductEntryForm } from './new-product-entry-form';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    className,
  }: React.PropsWithChildren<{ href: string; className?: string }>) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

vi.mock('@/app/(protected)/tours/actions', () => ({
  createTourStudioAction: vi.fn(async () => ({ status: 'idle', message: '' })),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

describe('NewProductEntryForm', () => {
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

  it('renders the creation entry screen without the editable wizard progress', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <NewProductEntryForm
          references={{
            categories: [{ id: 'cat-tour', name: 'Tour' }],
            locations: [],
            destinations: [],
          }}
        />
      );
    });

    expect(container.textContent).toContain('Create a new product');
    expect(container.textContent).toContain('Activity review process');
    expect(container.textContent).toContain('The editable wizard starts at Main information.');
    expect(container.textContent).not.toContain('Current product');
  });
});
