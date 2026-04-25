import type { OptionEditorSectionId } from './option-editor-sections';

export type OptionLiveSectionCompletionState = 'ready' | 'watch' | 'blocked';

export interface OptionEditorLiveSnapshot {
  title: string;
  price: number | null;
  pricingType: string;
  selectedAgeRangeIds: string[];
  languageCount: number;
  logisticsMode: 'none' | 'meeting-point' | 'pickup';
  meetingPoint: string;
  meetingOverrideAddress: string;
  meetingAddressesCount: number;
  pickupAreasCount: number;
  availabilityType: 'START_TIME' | 'OPENING_HOURS';
  scheduleTimeSlotCount: number;
  operatingWindowCount: number;
  hasRecurrence: boolean;
  travelerPricingCount: number;
  pricingTierCount: number;
  pricingDateBlockCount: number;
  addonCount: number;
  groupSizeBandCount: number;
  groupPriceTierCount: number;
  maxGroupsPerTimeSlot: number | null;
  hasCutoffSignals: boolean;
}

function isGroupPricingBasis(value: string | null | undefined) {
  return ['PER_GROUP', 'PER_VEHICLE', 'PER_BOAT', 'PER_TABLE', 'PER_PACKAGE'].includes(value ?? '');
}

export function getOptionEditorLiveSectionCompletion(
  snapshot: OptionEditorLiveSnapshot
): Record<OptionEditorSectionId, OptionLiveSectionCompletionState> {
  const hasOptionSetupBasics = snapshot.languageCount > 0;
  const hasMeetingCoverage =
    snapshot.meetingPoint.trim().length > 0 ||
    snapshot.meetingOverrideAddress.trim().length > 0 ||
    snapshot.meetingAddressesCount > 0;
  const hasScheduleCoverage =
    snapshot.scheduleTimeSlotCount > 0 ||
    snapshot.operatingWindowCount > 0 ||
    snapshot.hasRecurrence;
  const isGroupPricing = isGroupPricingBasis(snapshot.pricingType);
  const hasPricingStructure = isGroupPricing
    ? snapshot.groupSizeBandCount > 0 &&
      snapshot.groupPriceTierCount > 0 &&
      (snapshot.maxGroupsPerTimeSlot ?? 0) > 0
    : snapshot.selectedAgeRangeIds.length > 0;
  const availabilityPricingBlocked =
    !hasOptionSetupBasics ||
    !hasScheduleCoverage ||
    !hasPricingStructure ||
    (snapshot.availabilityType !== 'OPENING_HOURS' && snapshot.scheduleTimeSlotCount === 0);
  const availabilityPricingReady =
    !availabilityPricingBlocked &&
    (snapshot.pricingDateBlockCount > 0 ||
      snapshot.pricingTierCount > 0 ||
      snapshot.travelerPricingCount > 0 ||
      snapshot.groupPriceTierCount > 0 ||
      snapshot.addonCount > 0);

  return {
    'option-setup': !hasOptionSetupBasics ? 'blocked' : 'ready',
    'meeting-point-pickup':
      snapshot.logisticsMode === 'none'
        ? 'blocked'
        : snapshot.logisticsMode === 'pickup'
          ? snapshot.pickupAreasCount > 0
            ? 'ready'
            : 'blocked'
          : hasMeetingCoverage
            ? 'ready'
            : 'blocked',
    'availability-pricing': availabilityPricingBlocked
      ? 'blocked'
      : availabilityPricingReady
        ? 'ready'
        : 'watch',
    cutoff: snapshot.hasCutoffSignals ? 'ready' : 'watch',
  };
}

export function canContinueFromOptionSection(
  snapshot: OptionEditorLiveSnapshot,
  currentSection: OptionEditorSectionId
) {
  const state = getOptionEditorLiveSectionCompletion(snapshot)[currentSection];
  return state !== 'blocked';
}
