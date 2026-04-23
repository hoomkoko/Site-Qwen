// @vitest-environment jsdom

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SafeResponsiveChart } from './safe-responsive-chart';

describe('SafeResponsiveChart', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;
  let resizeCallback: ResizeObserverCallback | null = null;
  let observedNode: Element | null = null;

  beforeEach(() => {
    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback;
      }

      observe(target: Element) {
        observedNode = target;
      }

      disconnect() {}
    }

    vi.stubGlobal('ResizeObserver', MockResizeObserver);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    vi.unstubAllGlobals();
    container?.remove();
    container = null;
    root = null;
    resizeCallback = null;
    observedNode = null;
  });

  it('waits for a positive size before rendering chart content', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <SafeResponsiveChart className="chart-frame">
          <div data-testid="chart-content">Chart ready</div>
        </SafeResponsiveChart>
      );
    });

    const frame = container.querySelector('.chart-frame');

    expect(frame?.getAttribute('data-chart-ready')).toBe('false');
    expect(container.textContent).not.toContain('Chart ready');
    expect(observedNode).toBe(frame);

    await act(async () => {
      resizeCallback?.(
        [
          {
            contentRect: { width: 640, height: 240 } as DOMRectReadOnly,
          } as ResizeObserverEntry,
        ],
        {} as ResizeObserver
      );
    });

    expect(frame?.getAttribute('data-chart-ready')).toBe('true');
    expect(frame?.getAttribute('data-chart-width')).toBe('640');
    expect(frame?.getAttribute('data-chart-height')).toBe('240');
    expect(container.textContent).toContain('Chart ready');
  });
});
