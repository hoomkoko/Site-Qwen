import { describe, expect, it } from 'vitest';

import {
  canContinueFromOptionSection,
  getOptionEditorLiveSectionCompletion,
  type OptionEditorLiveSnapshot,
} from './option-editor-live-validation';

function baseSnapshot(): OptionEditorLiveSnapshot {
  return {
    title: 'Sunset Cruise',
    price: 95,
    pricingType: 'PER_PERSON',
    selectedAgeRangeIds: ['adult', 'child'],
    languageCount: 1,
    logisticsMode: 'meeting-point',
    meetingPoint: 'Kabatas Pier',
    meetingOverrideAddress: '',
    meetingAddressesCount: 0,
    pickupAreasCount: 0,
    availabilityType: 'START_TIME',
    scheduleTimeSlotCount: 1,
    operatingWindowCount: 0,
    hasRecurrence: true,
    travelerPricingCount: 2,
    pricingTierCount: 1,
    pricingDateBlockCount: 0,
    addonCount: 1,
    groupSizeBandCount: 0,
    groupPriceTierCount: 0,
    maxGroupsPerTimeSlot: null,
    hasCutoffSignals: true,
  };
}

describe('option-editor-live-validation', () => {
  it('marks all steps ready for a complete snapshot', () => {
    const completion = getOptionEditorLiveSectionCompletion(baseSnapshot());

    expect(completion).toEqual({
      'option-setup': 'ready',
      'meeting-point-pickup': 'ready',
      'availability-pricing': 'ready',
      cutoff: 'ready',
    });
  });

  it('blocks meeting/pickup step when pickup has no coverage', () => {
    const snapshot = {
      ...baseSnapshot(),
      logisticsMode: 'pickup' as const,
      meetingPoint: '',
      pickupAreasCount: 0,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['meeting-point-pickup']).toBe('blocked');
    expect(canContinueFromOptionSection(snapshot, 'meeting-point-pickup')).toBe(false);
  });

  it('blocks availability when schedule details are missing', () => {
    const snapshot = {
      ...baseSnapshot(),
      scheduleTimeSlotCount: 0,
      operatingWindowCount: 0,
      hasRecurrence: false,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['availability-pricing']).toBe('blocked');
  });

  it('blocks option setup when no language delivery modes are configured', () => {
    const snapshot = {
      ...baseSnapshot(),
      languageCount: 0,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['option-setup']).toBe('blocked');
  });

  it('allows group pricing to complete without traveler categories', () => {
    const snapshot: OptionEditorLiveSnapshot = {
      ...baseSnapshot(),
      pricingType: 'PER_GROUP',
      selectedAgeRangeIds: [],
      travelerPricingCount: 0,
      pricingTierCount: 0,
      groupSizeBandCount: 1,
      groupPriceTierCount: 1,
      maxGroupsPerTimeSlot: 2,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['availability-pricing']).toBe('ready');
  });
});
