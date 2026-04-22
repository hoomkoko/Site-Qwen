// @vitest-environment jsdom

import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createEmptyTourStudio } from '@/lib/super-admin-studio-data';

import { TourStudioEditorForm } from './tour-studio-editor-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('@/app/(protected)/tours/actions', () => ({
  createTourStudioAction: vi.fn(async () => ({ status: 'idle', message: '' })),
  updateTourStudioAction: vi.fn(async () => ({ status: 'idle', message: '' })),
}));

vi.mock('@/lib/use-unsaved-changes', () => ({
  useUnsavedChanges: () => ({
    isDirty: false,
    markDirty: vi.fn(),
    markClean: vi.fn(),
  }),
}));

vi.mock('@/hooks/use-unsaved-changes-guard', () => ({
  useUnsavedChangesGuard: () => ({
    confirmDiscard: () => true,
  }),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  }),
}));

vi.mock('@/components/shell/status-badge', () => ({
  StatusBadge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('@/components/ui/control-plane-primitives', () => ({
  UnsavedChangesBar: () => null,
  ValidationSummaryPanel: () => null,
}));

vi.mock('@/components/data/inline-repeater-table', () => ({
  InlineRepeaterTable: () => null,
}));

vi.mock('@/components/feature/media/media-picker-field', () => ({
  MediaPickerField: () => null,
  MediaPickerMultiField: () => null,
}));

vi.mock('@/components/forms/google-maps-picker', () => ({
  GoogleMapsPicker: () => null,
}));

vi.mock('@/components/forms/taxonomy-multi-select', () => ({
  TaxonomyMultiSelect: () => null,
}));

vi.mock('./guarded-back-link', () => ({
  GuardedBackLink: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

describe('TourStudioEditorForm', () => {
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

  it('advances to the next section when the workspace controls the requested section', async () => {
    function ControlledHarness() {
      const [section, setSection] = useState<'create-new-product' | 'main-information'>(
        'create-new-product'
      );

      return (
        <TourStudioEditorForm
          studio={createEmptyTourStudio({
            categories: [{ id: 'cat-tour', name: 'Tour' }],
          })}
          requestedSection={section}
          onSectionChange={setSection}
          showInternalHeader={false}
        />
      );
    }

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<ControlledHarness />);
    });

    const mainInformationSection = container.querySelector('#tour-highlights');
    expect(mainInformationSection?.getAttribute('data-collapsed')).toBe('true');

    const languageSelect = container.querySelector(
      'select[name="productLanguage"]'
    ) as HTMLSelectElement | null;
    const categoryRadio = container.querySelector(
      'input[name="categoryId"]'
    ) as HTMLInputElement | null;

    await act(async () => {
      if (languageSelect) {
        languageSelect.value = 'English';
        languageSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (categoryRadio) {
        categoryRadio.checked = true;
        categoryRadio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    const continueButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Continue'
    );

    expect(continueButton).toBeInstanceOf(HTMLButtonElement);

    await act(async () => {
      continueButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(mainInformationSection?.getAttribute('data-collapsed')).toBe('false');
  });

  it('does not advance past the foundation step when language and category are missing', async () => {
    function ControlledHarness() {
      const [section, setSection] = useState<'create-new-product' | 'main-information'>(
        'create-new-product'
      );

      return (
        <TourStudioEditorForm
          studio={createEmptyTourStudio()}
          requestedSection={section}
          onSectionChange={setSection}
          showInternalHeader={false}
        />
      );
    }

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<ControlledHarness />);
    });

    const mainInformationSection = container.querySelector('#tour-highlights');
    expect(mainInformationSection?.getAttribute('data-collapsed')).toBe('true');

    const continueButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Continue'
    );

    await act(async () => {
      continueButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(mainInformationSection?.getAttribute('data-collapsed')).toBe('true');
  });
});
