import { describe, expect, it } from 'vitest';

import {
  createEmptyOptionCard,
  createEmptyTourStudio,
  deriveTourOperationalSummary,
} from './super-admin-studio-data';
import { formatCurrencyAmount } from './format-helpers';

describe('super-admin-studio-data', () => {
  it('keeps missing hero media as a draft warning instead of a blocker', () => {
    const studio = createEmptyTourStudio();

    expect(studio.blockers).toContain('At least one active option is required before publish.');
    expect(studio.blockers.some((item) => item.toLowerCase().includes('hero media'))).toBe(false);
    expect(studio.warnings).toContain('Hero media is still missing.');
  });

  it('derives product-shell operational summaries from sellable option-owned data', () => {
    const summary = deriveTourOperationalSummary(
      [
        createEmptyOptionCard({
          id: 'option-1',
          title: 'Shared Morning Cruise',
          status: 'active',
          isDefault: true,
          price: 80,
          childPrice: 45,
          cancellationHrs: 24,
          pricingType: 'PER_PERSON',
          languages: ['English', 'Turkish'],
          meetingPoint: 'Kabatas Pier',
          meetingOverride: {
            address: 'Kabatas Pier',
            pickupOverrideEnabled: true,
          },
          capacityRules: {
            maxGuests: 24,
          },
          optionContent: {
            guestExperience: {
              addons: [
                { id: 'pickup', label: 'Hotel pickup', amount: 20, pricingMode: 'one_time' },
              ],
              requiredQuestions: [{ question: 'Hotel name', hint: 'Required for pickup' }],
              conditionalQuestions: [{ question: 'Child age', condition: 'when childCount > 0' }],
            },
          },
        }),
        createEmptyOptionCard({
          id: 'option-2',
          title: 'Private Sunset Cruise',
          status: 'draft',
          price: 240,
          cancellationHrs: 24,
          pricingType: 'PER_GROUP',
          languages: ['English'],
          meetingPoint: 'Galataport',
          capacityRules: {
            maxGuests: 10,
          },
          optionContent: {
            guestExperience: {
              addons: [
                {
                  id: 'cake',
                  label: 'Celebration cake',
                  amount: 35,
                  pricingMode: 'quantity_based',
                },
              ],
              requiredQuestions: [{ question: 'Lead guest phone', hint: 'Ops contact' }],
            },
          },
        }),
        createEmptyOptionCard({
          id: 'option-3',
          title: 'Archived Archive',
          status: 'archived',
          price: 30,
          languages: ['French'],
          optionContent: {
            guestExperience: {
              requiredQuestions: [{ question: 'Ignore me', hint: '' }],
            },
          },
        }),
      ],
      'USD'
    );

    expect(summary.activeOptionsCount).toBe(2);
    expect(summary.lowestActivePrice).toBe(80);
    expect(summary.fromPriceSummary).toBe('From $80');
    expect(summary.lowestActivePricingType).toBe('PER_PERSON');
    expect(summary.defaultCapacity).toBe(24);
    expect(summary.guideLanguages).toEqual(['English', 'Turkish']);
    expect(summary.aggregatedLanguageSummary).toBe('English, Turkish');
    expect(summary.meetingMode).toBe('Meeting and pickup vary by option');
    expect(summary.meetingPointsCount).toBe(2);
    expect(summary.pickupSummary).toBe('Pickup available on 1 active option(s)');
    expect(summary.aggregatedLogisticsSummary).toContain('Meeting and pickup vary by option');
    expect(summary.aggregatedLogisticsSummary).toContain('Pickup available on 1 active option(s)');
    expect(summary.aggregatedCancellationSummary).toBe('Free cancellation until 24h before start');
    expect(summary.bookingQuestionsCount).toBe(4);
    expect(summary.bookingQuestions.map((item) => item.question)).toEqual([
      'Hotel name',
      'Child age',
      'Hotel address',
      'Lead guest phone',
    ]);
    expect(summary.addonsCount).toBe(2);
    expect(summary.addons.map((item) => item.label)).toEqual(['Hotel pickup', 'Celebration cake']);
    expect(summary.addons.map((item) => item.pricingMode)).toEqual([
      'per_booking',
      'quantity_based',
    ]);
  });

  it('keeps Tour Studio summaries renderable when legacy currency labels are stored', () => {
    const summary = deriveTourOperationalSummary(
      [
        createEmptyOptionCard({
          id: 'option-legacy-currency',
          title: 'Legacy priced option',
          status: 'active',
          isDefault: true,
          price: 120,
          pricingType: 'PER_PERSON',
        }),
      ],
      'TL'
    );

    expect(summary.fromPriceSummary).toBe(`From ${formatCurrencyAmount(120, 'TRY')}`);
  });
});
