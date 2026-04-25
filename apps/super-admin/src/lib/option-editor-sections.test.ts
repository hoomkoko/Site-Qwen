import { createEmptyOptionCard } from './super-admin-studio-data';
import { getOptionEditorSectionCompletion } from './option-consistency-checks';
import { OPTION_EDITOR_SECTIONS } from './option-editor-sections';

describe('OPTION_EDITOR_SECTIONS', () => {
  it('keeps the locked 4-step option wizard order', () => {
    expect(OPTION_EDITOR_SECTIONS.map((section) => section.label)).toEqual([
      'Option setup',
      'Meeting point or pickup',
      'Availability & Pricing',
      'Cut-off',
    ]);
  });
});

describe('getOptionEditorSectionCompletion', () => {
  it('marks all operational sections ready for a well-configured option', () => {
    const option = createEmptyOptionCard({
      title: 'Sunset Cruise - Premium Deck',
      description: 'Front-row sunset seating with drink service.',
      price: 95,
      pricingType: 'PER_PERSON',
      scheduleSummary: 'Daily departures',
      timeSlots: ['19:00'],
      languages: ['en'],
      meetingSummary: 'Kabatas Pier',
      cancellationHrs: 24,
      originalPrice: 110,
      pricingTiers: [{ label: 'Adult', amount: 95, kind: 'adult' }],
      optionContent: {
        pricing: {
          ageRangeIds: ['adult', 'child', 'infant'],
          travelerTypePricing: [
            { travelerType: 'adult', price: 95 },
            { travelerType: 'child', price: 75 },
            { travelerType: 'infant', price: 0, isFree: true },
          ],
          childMustBeWithAdult: true,
        },
        operations: {
          cutoff: {
            defaultCutoffLabel: '24h',
          },
        },
        guestExperience: {
          requiredQuestions: [{ question: 'Lead traveler name' }],
          addons: [{ label: 'Celebration cake', amount: 25 }],
        },
      },
    });

    expect(getOptionEditorSectionCompletion(option)).toEqual({
      'option-setup': 'ready',
      'meeting-point-pickup': 'ready',
      'availability-pricing': 'ready',
      cutoff: 'ready',
    });
  });

  it('treats opening-hours posture as time-slot ready without departure rows', () => {
    const option = createEmptyOptionCard({
      title: 'Museum Pass',
      price: 45,
      pricingType: 'PER_PERSON',
      scheduleSummary: 'Open daily',
      meetingSummary: 'Main gate',
      languages: ['en'],
      optionContent: {
        pricing: {
          ageRangeIds: ['adult'],
          travelerTypePricing: [{ travelerType: 'adult', price: 45 }],
        },
        operations: {
          availabilityType: 'OPENING_HOURS',
        },
      },
    });

    const completion = getOptionEditorSectionCompletion(option);

    expect(completion['availability-pricing']).toBe('ready');
  });

  it('blocks option setup when no language is selected', () => {
    const option = createEmptyOptionCard({
      title: 'Private Yacht',
      price: 240,
      pricingType: 'PER_GROUP',
      scheduleSummary: 'Daily departures',
      meetingSummary: 'Galataport',
    });

    expect(getOptionEditorSectionCompletion(option)['option-setup']).toBe('blocked');
  });

  it('does not require traveler categories for a complete group-priced option', () => {
    const option = createEmptyOptionCard({
      title: 'Private Yacht',
      price: 500,
      pricingType: 'PER_GROUP',
      scheduleSummary: 'Daily departures',
      timeSlots: ['10:00'],
      meetingSummary: 'Marina gate',
      languages: ['en'],
      capacityRules: { perBookingMax: 2, maxGuests: 8 },
      pricingTiers: [{ label: 'Group size 1-4', amount: 500, kind: 'group_size' }],
      optionContent: {
        pricing: {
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

    expect(getOptionEditorSectionCompletion(option)['availability-pricing']).toBe('ready');
  });

  it('marks option setup ready when language coverage is configured', () => {
    const option = createEmptyOptionCard({
      title: 'Family Morning Cruise',
      price: 90,
      childPrice: 55,
      pricingType: 'PER_PERSON',
      scheduleSummary: 'Daily departures',
      meetingSummary: 'Kabatas Pier',
      languages: ['en'],
      optionContent: {
        pricing: {
          ageRangeIds: ['adult', 'child'],
        },
      },
    });

    expect(getOptionEditorSectionCompletion(option)['option-setup']).toBe('ready');
  });
});
