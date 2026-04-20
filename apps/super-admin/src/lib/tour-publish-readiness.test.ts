import { describe, expect, it } from 'vitest';

import { createEmptyOptionCard, createEmptyTourStudio } from './super-admin-studio-data';
import { evaluateTourPublishReadiness } from './tour-publish-readiness';

describe('tour-publish-readiness', () => {
  it('uses hero image as the only product-level publish blocker in v1', () => {
    const studio = createEmptyTourStudio();
    studio.heroImage = null;
    studio.slug = null;
    studio.highlights = [];
    studio.itineraryDraft = [];
    studio.options = [
      createEmptyOptionCard({
        id: 'opt-ready',
        title: 'Ready Option',
        status: 'active',
        pricingType: 'PER_PERSON',
        price: 120,
        timeSlots: ['09:00'],
        meetingPoint: 'Kabatas Pier',
        meetingOverride: { address: 'Kabatas Pier' },
        optionContent: {
          operations: {
            datePlanIds: ['summer-2026'],
          },
        },
      }),
    ];

    const readiness = evaluateTourPublishReadiness(studio);

    expect(readiness.blockers).toEqual(['Hero media is missing.']);
    expect(readiness.blockers.some((item) => item.toLowerCase().includes('slug'))).toBe(false);
    expect(readiness.blockers.some((item) => item.toLowerCase().includes('itinerary'))).toBe(false);
    expect(readiness.blockers.some((item) => item.toLowerCase().includes('highlight'))).toBe(false);
  });

  it('blocks active options that miss minimum-sellability requirements', () => {
    const studio = createEmptyTourStudio();
    studio.heroImage = 'hero-image-id';
    studio.options = [
      createEmptyOptionCard({
        id: 'opt-min',
        title: '',
        status: 'active',
        pricingType: '',
        price: 0,
        timeSlots: [],
        meetingPoint: null,
        meetingOverride: null,
        optionContent: {
          operations: {
            datePlanIds: [],
          },
        },
      }),
    ];

    const readiness = evaluateTourPublishReadiness(studio);

    expect(readiness.blockers).toContain('Option #1 is missing option title.');
    expect(readiness.blockers).toContain('Option #1 is missing pricing basis.');
    expect(readiness.blockers).toContain('Option #1 is missing a valid price structure.');
    expect(readiness.blockers).toContain('Option #1 is missing an active date plan.');
    expect(readiness.blockers).toContain('Option #1 is missing at least one slot.');
    expect(readiness.blockers).toContain(
      'Option #1 is missing logistics mode (pickup or meeting point).'
    );
  });

  it('passes pickup-required hotel field generation and only blocks missing pickup zones', () => {
    const studio = createEmptyTourStudio();
    studio.heroImage = 'hero-image-id';
    studio.options = [
      createEmptyOptionCard({
        id: 'opt-pickup',
        title: 'Pickup Option',
        status: 'active',
        pricingType: 'PER_PERSON',
        price: 95,
        timeSlots: ['11:00'],
        meetingPoint: null,
        meetingOverride: { pickupOverrideEnabled: true },
        optionContent: {
          operations: {
            datePlanIds: ['summer-2026'],
            pickupZoneIds: [],
          },
        },
      }),
    ];

    const readiness = evaluateTourPublishReadiness(studio);

    expect(readiness.blockers).toContain(
      'Option "Pickup Option" has pickup enabled but no pickup zone assigned.'
    );
    expect(
      readiness.blockers.some((item) =>
        item.includes('system-required hotel fields are not generated')
      )
    ).toBe(false);
  });
});
