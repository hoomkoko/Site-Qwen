// @vitest-environment jsdom

import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { updateTourStudioAction } from '@/app/(protected)/tours/actions';
import { createEmptyTourStudio } from '@/lib/super-admin-studio-data';

import { TourStudioEditorForm } from './tour-studio-editor-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock('@/app/(protected)/tours/actions', () => ({
  deleteTourVerticalVideoAction: vi.fn(async () => ({ status: 'success', message: 'Deleted' })),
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
}));

vi.mock('@/components/data/inline-repeater-table', () => ({
  InlineRepeaterTable: () => null,
}));

vi.mock('@/components/feature/media/media-picker-field', () => ({
  MediaPickerField: ({ label, hint }: { label?: string; hint?: string }) => (
    <div>
      {label ?? 'Media Picker'}
      {hint}
    </div>
  ),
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

const updateTourStudioActionMock = vi.mocked(updateTourStudioAction);

describe('TourStudioEditorForm', () => {
  let container: HTMLDivElement | null = null;
  let root: Root | null = null;

  afterEach(async () => {
    updateTourStudioActionMock.mockReset();
    updateTourStudioActionMock.mockResolvedValue({ status: 'idle', message: '' });
    if (root) {
      await act(async () => {
        root?.unmount();
      });
    }
    container?.remove();
    root = null;
    container = null;
  });

  it('starts the editable wizard at main information with a save-and-continue footer', async () => {
    function ControlledHarness() {
      const [section, setSection] = useState<'main-information' | 'locations'>('main-information');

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

    expect(container.textContent).not.toContain('Create a new product');

    const locationsSection = container.querySelector('#tour-itinerary');
    expect(locationsSection?.getAttribute('data-collapsed')).toBe('true');

    const saveContinueButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Save and continue'
    );

    expect(saveContinueButton).toBeInstanceOf(HTMLButtonElement);

    const locationsButton = Array.from(container.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Locations')
    );

    expect(locationsButton).toBeInstanceOf(HTMLButtonElement);

    await act(async () => {
      locationsButton?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    expect(locationsSection?.getAttribute('data-collapsed')).toBe('false');
    expect(container.textContent).toContain('Storefront geography');
    expect(container.textContent).not.toContain('Meeting & pickup');
    expect(container.textContent).not.toContain('Meeting and pickup point');
    expect(container.textContent).not.toContain('Select on map');
  });

  it('preserves hidden foundation fields without showing the create-entry UI', async () => {
    const studio = createEmptyTourStudio();
    studio.categoryId = 'cat-1';
    studio.tourContent = {
      admin: {
        productLanguage: 'English',
      },
    };
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<TourStudioEditorForm studio={studio} showInternalHeader={false} />);
    });

    expect(container.textContent).not.toContain('Create a new product');
    expect(
      (container.querySelector('input[name="productLanguage"]') as HTMLInputElement | null)?.value
    ).toBe('English');
    expect(
      (container.querySelector('input[name="categoryId"]') as HTMLInputElement | null)?.value
    ).toBe('cat-1');
  });

  it('labels horizontal and vertical video inputs by storefront behavior', async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <TourStudioEditorForm studio={createEmptyTourStudio()} showInternalHeader={false} />
      );
    });

    expect(container.textContent).toContain('Horizontal Video URL');
    expect(container.textContent).toContain('Vertical Video URL');
    expect(container.textContent).toContain('Watch Video action at the top of the PDP');
    expect(container.textContent.indexOf('Vertical Video URL')).toBeLessThan(
      container.textContent.indexOf('Horizontal Video URL')
    );
  });

  it('keeps destination and location selects controlled while editing the locations step', async () => {
    const studio = createEmptyTourStudio({
      destinations: [
        { id: 'dest-istanbul', name: 'Istanbul' },
        { id: 'dest-cappadocia', name: 'Cappadocia' },
      ],
      locations: [
        { id: 'loc-kabatas', name: 'Kabatas', country: 'Turkey' },
        { id: 'loc-goreme', name: 'Goreme', country: 'Turkey' },
      ],
    });
    studio.destinationId = 'dest-istanbul';
    studio.locationId = 'loc-kabatas';

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <TourStudioEditorForm
          studio={studio}
          requestedSection="locations"
          showInternalHeader={false}
        />
      );
    });

    const destinationSelect = container.querySelector(
      'select[name="destinationId"]'
    ) as HTMLSelectElement | null;
    const locationSelect = container.querySelector(
      'select[name="locationId"]'
    ) as HTMLSelectElement | null;

    expect(destinationSelect?.value).toBe('dest-istanbul');
    expect(locationSelect?.value).toBe('loc-kabatas');

    await act(async () => {
      if (destinationSelect) {
        destinationSelect.value = 'dest-cappadocia';
        destinationSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (locationSelect) {
        locationSelect.value = 'loc-goreme';
        locationSelect.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    expect(destinationSelect?.value).toBe('dest-cappadocia');
    expect(locationSelect?.value).toBe('loc-goreme');
  });

  it('handles one successful save result only once across parent rerenders', async () => {
    updateTourStudioActionMock.mockResolvedValueOnce({
      status: 'success',
      message: 'Tour studio changes saved to the shared admin gateway.',
    });

    const studio = createEmptyTourStudio();
    studio.tour.id = 'tour-1';
    const firstSaveSuccess = vi.fn();
    const secondSaveSuccess = vi.fn();

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <TourStudioEditorForm
          studio={studio}
          showInternalHeader={false}
          onSaveSuccess={firstSaveSuccess}
        />
      );
    });

    const form = container.querySelector('form') as HTMLFormElement | null;
    expect(form).toBeInstanceOf(HTMLFormElement);

    await act(async () => {
      form?.requestSubmit();
    });

    expect(firstSaveSuccess).toHaveBeenCalledTimes(1);

    await act(async () => {
      root?.render(
        <TourStudioEditorForm
          studio={studio}
          showInternalHeader={false}
          onSaveSuccess={secondSaveSuccess}
        />
      );
    });

    expect(firstSaveSuccess).toHaveBeenCalledTimes(1);
    expect(secondSaveSuccess).not.toHaveBeenCalled();
  });
});
