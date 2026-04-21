import { createEmptyOptionCard } from './super-admin-studio-data';
import { getOptionEditorSectionCompletion } from './option-consistency-checks';
import { OPTION_EDITOR_SECTIONS } from './option-editor-sections';

describe('OPTION_EDITOR_SECTIONS', () => {
  it('keeps the locked Section 4 operator workflow order', () => {
    expect(OPTION_EDITOR_SECTIONS.map((section) => section.label)).toEqual([
      'Identity',
      'Pricing Basis & Traveler Types',
      'Scheduling & Date Plans',
      'Time Slots',
      'Pricing Tiers & Date-Based Pricing',
      'Languages',
      'Meeting / Pickup',
      'Booking Questions',
      'Add-ons',
      'Policy',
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
      summaryBullets: ['Premium deck', 'Drink service'],
      scheduleSummary: 'Daily departures',
      timeSlots: ['19:00'],
      languages: ['en'],
      greetingLang: 'en',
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
          datePlanIds: ['summer-evenings'],
          slotDefinitions: [{ label: 'Sunset', startTime: '19:00' }],
        },
        guestExperience: {
          requiredQuestions: [{ question: 'Lead traveler name' }],
          addons: [{ label: 'Celebration cake', amount: 25 }],
        },
      },
    });

    expect(getOptionEditorSectionCompletion(option)).toEqual({
      identity: 'ready',
      'pricing-basis-traveler-types': 'ready',
      'scheduling-date-plans': 'ready',
      'time-slots': 'ready',
      'pricing-tiers-date-pricing': 'ready',
      languages: 'ready',
      'meeting-pickup': 'ready',
      'booking-questions': 'ready',
      'add-ons': 'ready',
      policy: 'ready',
    });
  });

  it('treats opening-hours posture as time-slot ready without departure rows', () => {
    const option = createEmptyOptionCard({
      title: 'Museum Pass',
      price: 45,
      pricingType: 'PER_PERSON',
      scheduleSummary: 'Open daily',
      meetingSummary: 'Main gate',
      optionContent: {
        pricing: {
          ageRangeIds: ['adult'],
          travelerTypePricing: [{ travelerType: 'adult', price: 45 }],
        },
        operations: {
          availabilityType: 'OPENING_HOURS',
          datePlanIds: ['all-year'],
        },
      },
    });

    const completion = getOptionEditorSectionCompletion(option);

    expect(completion['time-slots']).toBe('ready');
    expect(completion['scheduling-date-plans']).toBe('ready');
  });

  it('blocks Section 6 when no traveler categories are selected', () => {
    const option = createEmptyOptionCard({
      title: 'Private Yacht',
      price: 240,
      pricingType: 'PER_GROUP',
      scheduleSummary: 'Daily departures',
      meetingSummary: 'Galataport',
    });

    expect(getOptionEditorSectionCompletion(option)['pricing-basis-traveler-types']).toBe(
      'blocked'
    );
  });

  it('marks legacy traveler setup as watch until the structured pricing model is saved', () => {
    const option = createEmptyOptionCard({
      title: 'Family Morning Cruise',
      price: 90,
      childPrice: 55,
      pricingType: 'PER_PERSON',
      scheduleSummary: 'Daily departures',
      meetingSummary: 'Kabatas Pier',
      optionContent: {
        pricing: {
          ageRangeIds: ['adult', 'child'],
        },
      },
    });

    expect(getOptionEditorSectionCompletion(option)['pricing-basis-traveler-types']).toBe('watch');
  });
});
