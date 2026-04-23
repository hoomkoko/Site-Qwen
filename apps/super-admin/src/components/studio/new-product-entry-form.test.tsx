// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { NewProductEntryForm } from './new-product-entry-form';

vi.mock('@/app/(protected)/tours/actions', () => ({
  createTourStudioAction: vi.fn(),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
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
    container = null;
    root = null;
  });

  it('renders the aligned action group and required setup controls', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <NewProductEntryForm
          references={{
            categories: [
              { id: 'tour', name: 'Tour' },
              { id: 'entry-ticket', name: 'Entry ticket' },
            ],
            destinations: [],
            locations: [],
          }}
        />
      );
    });

    const actions = [...container.querySelectorAll('.ts-new-action-button')];
    const actionIcons = [...container.querySelectorAll('.ts-new-action-icon')];
    const languageSelect = container.querySelector('select[name="productLanguage"]');
    const categoryRadio = container.querySelector('input[type="radio"][name="categoryId"]');

    expect(actions).toHaveLength(2);
    expect(actionIcons).toHaveLength(2);
    expect(actions[0]?.textContent).toContain('Back');
    expect(actions[1]?.textContent).toContain('Continue');
    expect(languageSelect).toBeTruthy();
    expect(categoryRadio).toBeTruthy();
  });
});
