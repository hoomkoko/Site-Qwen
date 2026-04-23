// @vitest-environment jsdom

import { useEffect } from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useUnsavedChanges } from './use-unsaved-changes';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';

function createBeforeUnloadEvent() {
  const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;
  Object.defineProperty(event, 'returnValue', {
    configurable: true,
    writable: true,
    value: undefined,
  });
  return event;
}

describe('useUnsavedChanges', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;
  let latest: {
    unsaved: ReturnType<typeof useUnsavedChanges>;
    guard: ReturnType<typeof useUnsavedChangesGuard>;
  } | null = null;

  function Harness() {
    const unsaved = useUnsavedChanges();
    const guard = useUnsavedChangesGuard(unsaved.isDirty && !unsaved.isSubmitting);

    useEffect(() => {
      latest = { unsaved, guard };
    }, [guard, unsaved]);

    return null;
  }

  afterEach(async () => {
    vi.restoreAllMocks();

    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }

    container?.remove();
    container = null;
    root = null;
    latest = null;
  });

  it('warns on unload only while dirty and not actively submitting', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<Harness />);
    });

    const cleanEvent = createBeforeUnloadEvent();
    window.dispatchEvent(cleanEvent);
    expect(cleanEvent.defaultPrevented).toBe(false);

    await act(async () => {
      latest?.unsaved.markDirty();
    });

    const dirtyEvent = createBeforeUnloadEvent();
    window.dispatchEvent(dirtyEvent);
    expect(dirtyEvent.defaultPrevented).toBe(true);
    expect(dirtyEvent.returnValue).toBe('');

    await act(async () => {
      latest?.unsaved.markSubmitting();
    });

    const submittingEvent = createBeforeUnloadEvent();
    window.dispatchEvent(submittingEvent);
    expect(submittingEvent.defaultPrevented).toBe(false);

    await act(async () => {
      latest?.unsaved.markSubmitComplete();
    });

    const restoredEvent = createBeforeUnloadEvent();
    window.dispatchEvent(restoredEvent);
    expect(restoredEvent.defaultPrevented).toBe(true);

    await act(async () => {
      latest?.unsaved.markClean();
    });

    const cleanAgainEvent = createBeforeUnloadEvent();
    window.dispatchEvent(cleanAgainEvent);
    expect(cleanAgainEvent.defaultPrevented).toBe(false);
  });

  it('uses confirmDiscard only when the form is dirty outside an active submit', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<Harness />);
    });

    const confirmMock = vi.spyOn(window, 'confirm').mockReturnValue(false);

    expect(latest?.guard.confirmDiscard()).toBe(true);
    expect(confirmMock).not.toHaveBeenCalled();

    await act(async () => {
      latest?.unsaved.markDirty();
    });

    expect(latest?.guard.confirmDiscard()).toBe(false);
    expect(confirmMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      latest?.unsaved.markSubmitting();
    });

    expect(latest?.guard.confirmDiscard()).toBe(true);
    expect(confirmMock).toHaveBeenCalledTimes(1);
  });
});
