import { describe, expect, it } from 'vitest';

import { createEmptyOptionCard } from './super-admin-studio-data';
import { getOptionEditorSectionCompletion } from './option-consistency-checks';

describe('option-consistency-checks', () => {
  it('marks all option wizard steps ready for a sellable pickup option', () => {
    const option = createEmptyOptionCard({
      id: 'option-1',
      title: 'Hotel pickup yacht cruise',
      status: 'active',
      price: 220,
      pricingType: 'PER_GROUP',
      scheduleSummary: 'Daily departures',
      meetingSummary: 'Pickup enabled',
      description: 'Private yacht cruise with hotel pickup and afternoon tea.',
      languages: ['English'],
      timeSlots: ['14:00'],
      reserveNowPay: true,
      cancellationHrs: 24,
      optionContent: {
        pricing: {
          groupSizeBands: [{ id: 'group-size-1', from: 1, to: 4 }],
          groupPriceTiers: [
            {
              id: 'group-price-1',
              bandId: 'group-size-1',
              bandType: 'group',
              customerPays: 220,
            },
          ],
          maxGroupsPerTimeSlot: 1,
        },
        guestExperience: {
          requiredQuestions: [{ question: 'Hotel name' }],
          addons: [{ label: 'Sparkling wine', amount: 30 }],
        },
        operations: {
          availabilityType: 'START_TIME',
          logistics: {
            pickupAreas: [{ label: 'Besiktas hotels' }],
          },
        },
      },
      scheduleRules: {
        recurrence: {
          bookingCutoffHours: 12,
        },
      },
      capacityRules: {
        perBookingMax: 1,
        maxGuests: 4,
      },
      meetingOverride: {
        pickupOverrideEnabled: true,
      },
    });

    expect(getOptionEditorSectionCompletion(option)).toEqual({
      'option-setup': 'ready',
      'meeting-point-pickup': 'ready',
      'availability-pricing': 'ready',
      cutoff: 'ready',
    });
  });

  it('blocks the meeting-point or pickup step when pickup mode has no coverage', () => {
    const option = createEmptyOptionCard({
      id: 'option-2',
      title: 'Pickup pending coverage',
      status: 'active',
      price: 90,
      pricingType: 'PER_PERSON',
      meetingSummary: 'Pickup enabled · coverage missing',
      meetingOverride: {
        pickupOverrideEnabled: true,
      },
      optionContent: {
        pricing: {
          ageRangeIds: ['adult'],
          travelerTypePricing: [{ travelerType: 'adult', price: 90 }],
        },
        operations: {
          availabilityType: 'START_TIME',
          logistics: {
            pickupAreas: [],
          },
        },
      },
      timeSlots: ['09:00'],
      scheduleSummary: 'Daily departures',
    });

    expect(getOptionEditorSectionCompletion(option)['meeting-point-pickup']).toBe('blocked');
  });
});
