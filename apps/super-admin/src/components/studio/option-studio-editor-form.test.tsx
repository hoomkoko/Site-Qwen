// @vitest-environment jsdom

import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createEmptyOptionCard } from '@/lib/super-admin-studio-data';

import { OptionStudioEditorForm } from './option-studio-editor-form';

vi.mock('@/app/(protected)/tours/actions', () => ({
  createOptionStudioAction: vi.fn(async () => ({ status: 'idle', message: '' })),
  updateOptionStudioAction: vi.fn(async () => ({ status: 'idle', message: '' })),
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

vi.mock('@/components/forms/day-of-week-selector', () => ({
  DayOfWeekSelector: () => null,
}));

vi.mock('@/components/data/inline-repeater-table', () => ({
  InlineRepeaterTable: () => null,
}));

vi.mock('@/components/data/language-selector', () => ({
  LANGUAGES: [
    { code: 'en', name: 'English' },
    { code: 'tr', name: 'Turkish' },
  ],
}));

vi.mock('@/components/forms/operating-window-builder', () => ({
  OperatingWindowBuilder: () => null,
}));

vi.mock('@/components/forms/taxonomy-multi-select', () => ({
  TaxonomyMultiSelect: () => null,
}));

vi.mock('@/components/forms/timezone-select', () => ({
  TimezoneSelect: () => null,
}));

vi.mock('./guarded-back-link', () => ({
  GuardedBackLink: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('./studio-submit-button', () => ({
  StudioSubmitButton: ({
    idleLabel,
    className,
    onClick,
  }: {
    idleLabel: string;
    className?: string;
    onClick?: () => void;
  }) => (
    <button type="button" className={className} onClick={onClick}>
      {idleLabel}
    </button>
  ),
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe('OptionStudioEditorForm', () => {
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

  it('shows only the two supported logistics branches', async () => {
    const option = createEmptyOptionCard({
      title: 'Sunset Cruise',
      price: 90,
      pricingType: 'PER_PERSON',
      optionContent: {
        pricing: {
          ageRangeIds: ['adult'],
          travelerTypePricing: [{ travelerType: 'adult', price: 90 }],
        },
      },
    });

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<OptionStudioEditorForm tourId="tour-1" option={option} />);
    });

    expect(container.textContent).toContain('They go to the starting point');
    expect(container.textContent).toContain('They get picked up');
    expect(container.textContent).not.toContain('None');
  });

  it('uses save-and-continue as the only forward footer action', async () => {
    function ControlledHarness() {
      const [initialSection] = useState<'option-setup'>('option-setup');

      const option = createEmptyOptionCard({
        title: 'Sunset Cruise',
        price: 90,
        pricingType: 'PER_PERSON',
        optionContent: {
          pricing: {
            ageRangeIds: ['adult'],
            travelerTypePricing: [{ travelerType: 'adult', price: 90 }],
          },
        },
      });

      return (
        <OptionStudioEditorForm tourId="tour-1" option={option} initialSection={initialSection} />
      );
    }

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(<ControlledHarness />);
    });

    const meetingSection = container.querySelector('#option-meeting-pickup');
    expect(meetingSection?.getAttribute('data-collapsed')).toBe('true');

    const continueButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Continue'
    );
    const saveContinueButton = Array.from(container.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Save and continue'
    );

    expect(continueButton).toBeUndefined();
    expect(saveContinueButton).toBeTruthy();
  });

  it('renders per-person pricing categories with payout and no commission column', async () => {
    const option = createEmptyOptionCard({
      title: 'Sunset Cruise',
      price: 90,
      pricingType: 'PER_PERSON',
      optionContent: {
        pricing: {
          ageRangeIds: ['adult'],
          travelerTypePricing: [{ travelerType: 'adult', price: 90 }],
        },
      },
    });

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <OptionStudioEditorForm
          tourId="tour-1"
          tourCurrency="EUR"
          option={option}
          initialSection="availability-pricing"
        />
      );
    });

    expect(container.textContent).toContain('Tell us more about your prices');
    expect(container.textContent).toContain('Payout');
    expect(container.textContent).toContain('EUR');
    expect(container.textContent).not.toContain('Commission');
    expect(container.textContent).not.toContain('Number of people per group/vehicle');
  });

  it('renders group pricing branch without traveler category cards', async () => {
    const option = createEmptyOptionCard({
      title: 'Private Yacht',
      price: 500,
      pricingType: 'PER_GROUP',
      capacityRules: { perBookingMax: 2, maxGuests: 8 },
      optionContent: {
        pricing: {
          pricingBasis: 'PER_GROUP',
          groupSizeBands: [{ id: 'group-size-1', from: 1, to: 4 }],
          groupPriceTiers: [
            {
              id: 'group-price-1',
              bandId: 'group-size-1',
              bandType: 'group',
              customerPays: 500,
              payoutAmount: 430,
            },
          ],
          maxGroupsPerTimeSlot: 2,
        },
      },
    });

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);

    await act(async () => {
      root?.render(
        <OptionStudioEditorForm
          tourId="tour-1"
          tourCurrency="TRY"
          option={option}
          initialSection="availability-pricing"
        />
      );
    });

    expect(container.textContent).toContain('Number of people per group/vehicle');
    expect(container.textContent).toContain('Max # of groups');
    expect(container.textContent).toContain('Payout');
    expect(container.textContent).toContain('TRY');
    expect(container.textContent).not.toContain('Offering multiple participant types');
    expect(container.textContent).not.toContain('Commission');
  });
});
