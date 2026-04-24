// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Drawer } from './drawer';

describe('Drawer', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    document.body.style.overflow = '';
    document.body.querySelectorAll('.ui-drawer, .ui-drawer-overlay').forEach((node) => {
      node.remove();
    });
    root = null;
    container = null;
    vi.clearAllMocks();
  });

  it('renders the panel through a body portal and traps global close events', async () => {
    const onClose = vi.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <Drawer open={true} onClose={onClose} title="Booking detail" subtitle="BK-001">
          <button type="button">Focusable action</button>
        </Drawer>
      );
    });

    const drawer = document.body.querySelector('.ui-drawer');
    const overlay = document.body.querySelector('.ui-drawer-overlay');

    expect(drawer?.parentElement).toBe(document.body);
    expect(overlay?.parentElement).toBe(document.body);
    expect(drawer?.getAttribute('role')).toBe('dialog');
    expect(drawer?.getAttribute('aria-modal')).toBe('true');
    expect(container.querySelector('.ui-drawer')).toBeNull();

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
