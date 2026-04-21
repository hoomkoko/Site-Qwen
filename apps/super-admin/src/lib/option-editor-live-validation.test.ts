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
    logisticsMode: 'meeting-point',
    meetingPoint: 'Kabatas Pier',
    meetingOverrideAddress: '',
    meetingAddressesCount: 0,
    pickupAreasCount: 0,
    pickupZoneSelectionCount: 0,
    availabilityType: 'START_TIME',
    slotDefinitionCount: 1,
    operatingWindowCount: 0,
    datePlanCount: 1,
    hasRecurrence: true,
    travelerPricingCount: 2,
    pricingTierCount: 1,
    pricingDateBlockCount: 0,
    addonCount: 1,
    hasConnectivitySignals: true,
    hasCutoffSignals: true,
  };
}

describe('option-editor-live-validation', () => {
  it('marks all steps ready for a complete snapshot', () => {
    const completion = getOptionEditorLiveSectionCompletion(baseSnapshot());

    expect(completion).toEqual({
      'option-setup': 'ready',
      'meeting-point-pickup': 'ready',
      'connectivity-settings': 'ready',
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
      pickupZoneSelectionCount: 0,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['meeting-point-pickup']).toBe('blocked');
    expect(canContinueFromOptionSection(snapshot, 'meeting-point-pickup')).toBe(false);
  });

  it('blocks availability when schedule details are missing', () => {
    const snapshot = {
      ...baseSnapshot(),
      datePlanCount: 0,
      slotDefinitionCount: 0,
      operatingWindowCount: 0,
      hasRecurrence: false,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['availability-pricing']).toBe('blocked');
  });

  it('keeps option setup at watch without structured traveler pricing rows', () => {
    const snapshot = {
      ...baseSnapshot(),
      travelerPricingCount: 0,
    };

    expect(getOptionEditorLiveSectionCompletion(snapshot)['option-setup']).toBe('watch');
  });
});
