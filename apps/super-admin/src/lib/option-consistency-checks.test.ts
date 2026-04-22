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
      summaryBullets: ['Private yacht', 'Hotel pickup included'],
      description: 'Private yacht cruise with hotel pickup and afternoon tea.',
      languages: ['English'],
      timeSlots: ['14:00'],
      reserveNowPay: true,
      cancellationHrs: 24,
      optionContent: {
        pricing: {
          travelerTypePricing: [{ travelerType: 'adult', price: 220 }],
        },
        guestExperience: {
          requiredQuestions: [{ question: 'Hotel name' }],
          languageModes: [{ language: 'English', inPerson: true, audio: false, written: false }],
          addons: [{ label: 'Sparkling wine', amount: 30 }],
        },
        operations: {
          availabilityType: 'START_TIME',
          slotDefinitions: [{ startTime: '14:00', label: 'Afternoon' }],
          datePlanIds: ['summer-2026'],
          pickupZoneIds: ['besiktas'],
        },
      },
      scheduleRules: {
        recurrence: {
          bookingCutoffHours: 12,
        },
      },
      meetingOverride: {
        pickupOverrideEnabled: true,
      },
    });

    expect(getOptionEditorSectionCompletion(option)).toEqual({
      'option-setup': 'ready',
      'meeting-point-pickup': 'ready',
      'connectivity-settings': 'ready',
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
          travelerTypePricing: [{ travelerType: 'adult', price: 90 }],
        },
        operations: {
          availabilityType: 'START_TIME',
          slotDefinitions: [{ startTime: '09:00', label: 'Morning' }],
          datePlanIds: ['summer-2026'],
          pickupZoneIds: [],
        },
      },
      timeSlots: ['09:00'],
      scheduleSummary: 'Daily departures',
    });

    expect(getOptionEditorSectionCompletion(option)['meeting-point-pickup']).toBe('blocked');
  });
});
