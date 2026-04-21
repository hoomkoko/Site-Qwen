import type { OptionEditorSectionId } from './option-editor-sections';

export type OptionLiveSectionCompletionState = 'ready' | 'watch' | 'blocked';

export interface OptionEditorLiveSnapshot {
  title: string;
  price: number | null;
  pricingType: string;
  selectedAgeRangeIds: string[];
  logisticsMode: 'none' | 'meeting-point' | 'pickup';
  meetingPoint: string;
  meetingOverrideAddress: string;
  meetingAddressesCount: number;
  pickupAreasCount: number;
  pickupZoneSelectionCount: number;
  availabilityType: 'START_TIME' | 'OPENING_HOURS';
  slotDefinitionCount: number;
  operatingWindowCount: number;
  datePlanCount: number;
  hasRecurrence: boolean;
  travelerPricingCount: number;
  pricingTierCount: number;
  pricingDateBlockCount: number;
  addonCount: number;
  hasConnectivitySignals: boolean;
  hasCutoffSignals: boolean;
}

function hasPositivePrice(value: number | null) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function getOptionEditorLiveSectionCompletion(
  snapshot: OptionEditorLiveSnapshot
): Record<OptionEditorSectionId, OptionLiveSectionCompletionState> {
  const hasOptionSetupBasics =
    snapshot.title.trim().length > 0 &&
    hasPositivePrice(snapshot.price) &&
    snapshot.pricingType.trim().length > 0 &&
    snapshot.selectedAgeRangeIds.length > 0;
  const hasStructuredTravelerPricing = snapshot.travelerPricingCount > 0;
  const pickupCoverageCount = snapshot.pickupAreasCount + snapshot.pickupZoneSelectionCount;
  const hasMeetingCoverage =
    snapshot.meetingPoint.trim().length > 0 ||
    snapshot.meetingOverrideAddress.trim().length > 0 ||
    snapshot.meetingAddressesCount > 0;
  const hasScheduleCoverage =
    snapshot.datePlanCount > 0 ||
    snapshot.slotDefinitionCount > 0 ||
    snapshot.operatingWindowCount > 0 ||
    snapshot.hasRecurrence;
  const availabilityPricingBlocked =
    !hasOptionSetupBasics ||
    !hasScheduleCoverage ||
    (snapshot.availabilityType !== 'OPENING_HOURS' && snapshot.slotDefinitionCount === 0);
  const availabilityPricingReady =
    !availabilityPricingBlocked &&
    (snapshot.datePlanCount > 0 ||
      snapshot.pricingDateBlockCount > 0 ||
      snapshot.pricingTierCount > 0 ||
      snapshot.travelerPricingCount > 0 ||
      snapshot.addonCount > 0);

  return {
    'option-setup': !hasOptionSetupBasics
      ? 'blocked'
      : hasStructuredTravelerPricing
        ? 'ready'
        : 'watch',
    'meeting-point-pickup':
      snapshot.logisticsMode === 'none'
        ? 'blocked'
        : snapshot.logisticsMode === 'pickup'
          ? pickupCoverageCount > 0
            ? 'ready'
            : 'blocked'
          : hasMeetingCoverage
            ? 'ready'
            : 'blocked',
    'connectivity-settings':
      snapshot.hasConnectivitySignals || snapshot.logisticsMode === 'pickup' ? 'ready' : 'watch',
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
