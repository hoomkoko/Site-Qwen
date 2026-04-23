// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Tooltip } from './tooltip';

describe('Tooltip', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    vi.useRealTimers();

    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    document.body.querySelectorAll('.ui-tooltip').forEach((node) => node.remove());
    container?.remove();
    root = null;
    container = null;
  });

  it('renders outside the trigger container and hides when activated', async () => {
    vi.useFakeTimers();

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <Tooltip content="Tour actions">
          <button type="button">...</button>
        </Tooltip>
      );
    });

    const wrapper = container.querySelector('.ui-tooltip-wrapper') as HTMLSpanElement | null;
    const trigger = container.querySelector('button') as HTMLButtonElement | null;

    expect(wrapper).toBeInstanceOf(HTMLSpanElement);
    expect(trigger).toBeInstanceOf(HTMLButtonElement);

    Object.defineProperty(wrapper, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        x: 200,
        y: 100,
        top: 100,
        right: 228,
        bottom: 128,
        left: 200,
        width: 28,
        height: 28,
        toJSON: () => {},
      }),
    });

    await act(async () => {
      trigger?.dispatchEvent(new Event('focusin', { bubbles: true }));
      vi.advanceTimersByTime(130);
    });

    const tooltip = document.body.querySelector('.ui-tooltip');
    expect(tooltip?.textContent).toBe('Tour actions');
    expect(container.querySelector('.ui-tooltip')).toBeNull();

    await act(async () => {
      trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(document.body.querySelector('.ui-tooltip')).toBeNull();
  });
});
