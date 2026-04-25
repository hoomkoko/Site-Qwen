import { Prisma } from '@/generated/prisma';

type OptionPayload = Record<string, unknown>;

export type PersistableOptionSnapshot = {
  price?: number | null;
  childPrice?: number | null;
  originalPrice?: number | null;
  discountPct?: number | null;
  pricingType?: string | null;
  ageRangeIds?: unknown;
  travelerTypePricing?: unknown;
  childMustBeWithAdult?: boolean | null;
  pricingDateBlocks?: unknown;
  addons?: unknown;
  requiredQuestions?: unknown;
  conditionalQuestions?: unknown;
  optionContent?: unknown;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function hasOwn(source: Record<string, unknown>, key: string) {
  return Object.prototype.hasOwnProperty.call(source, key);
}

function pruneUndefined(value: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined));
}

function hasMeaningfulValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

function emptyToNull(value: Record<string, unknown>) {
  return Object.values(value).some(hasMeaningfulValue) ? value : null;
}

export function toJsonField(value: unknown) {
  return value === null || value === undefined ? Prisma.DbNull : (value as Prisma.InputJsonValue);
}

export function mergeCanonicalOptionContent(
  baseContent: unknown,
  payload: PersistableOptionSnapshot,
  source: OptionPayload = payload
) {
  const current = asRecord(baseContent) ?? {};
  const currentPricing = asRecord(current.pricing) ?? {};
  const currentGuestExperience = asRecord(current.guestExperience) ?? {};
  const shouldPreserveDetailedGuestAddons =
    hasOwn(source, 'optionContent') && hasMeaningfulValue(currentGuestExperience.addons);

  const nextPricing = emptyToNull(
    pruneUndefined({
      ...currentPricing,
      pricingBasis: hasOwn(source, 'pricingType')
        ? payload.pricingType
        : currentPricing.pricingBasis,
      ageRangeIds: hasOwn(source, 'ageRangeIds') ? payload.ageRangeIds : currentPricing.ageRangeIds,
      travelerTypePricing: hasOwn(source, 'travelerTypePricing')
        ? payload.travelerTypePricing
        : currentPricing.travelerTypePricing,
      childMustBeWithAdult: hasOwn(source, 'childMustBeWithAdult')
        ? payload.childMustBeWithAdult
        : currentPricing.childMustBeWithAdult,
      pricingDateBlocks: hasOwn(source, 'pricingDateBlocks')
        ? payload.pricingDateBlocks
        : currentPricing.pricingDateBlocks,
    })
  );

  const nextGuestExperience = emptyToNull(
    pruneUndefined({
      ...currentGuestExperience,
      addons: shouldPreserveDetailedGuestAddons
        ? currentGuestExperience.addons
        : hasOwn(source, 'addons')
          ? payload.addons
          : currentGuestExperience.addons,
      requiredQuestions: hasOwn(source, 'requiredQuestions')
        ? payload.requiredQuestions
        : currentGuestExperience.requiredQuestions,
      conditionalQuestions: hasOwn(source, 'conditionalQuestions')
        ? payload.conditionalQuestions
        : currentGuestExperience.conditionalQuestions,
    })
  );

  return emptyToNull(
    pruneUndefined({
      ...current,
      pricing: nextPricing ?? undefined,
      guestExperience: nextGuestExperience ?? undefined,
    })
  );
}

export function applyOptionPayloadToSnapshot(
  baseSnapshot: Record<string, unknown>,
  payload: OptionPayload,
  source: OptionPayload = payload
) {
  const next = { ...baseSnapshot };
  const assign = (key: string) => {
    if (hasOwn(source, key)) {
      next[key] = payload[key];
    }
  };

  [
    'title',
    'description',
    'status',
    'price',
    'childPrice',
    'infantPrice',
    'originalPrice',
    'discountPct',
    'pricingType',
    'ageRangeIds',
    'travelerTypePricing',
    'childMustBeWithAdult',
    'pricingDateBlocks',
    'isDefault',
    'isPopular',
    'greetingLang',
    'reserveNowPay',
    'meetingPoint',
    'cancellationHrs',
    'sortOrder',
    'languages',
    'timeSlots',
    'summaryBullets',
    'availabilityNote',
    'meetingOverride',
    'pricingTiers',
    'scheduleRules',
    'capacityRules',
    'policyOverrides',
    'addons',
    'requiredQuestions',
    'conditionalQuestions',
  ].forEach(assign);

  next.optionContent = hasOwn(source, 'optionContent')
    ? mergeCanonicalOptionContent(payload.optionContent, payload, source)
    : mergeCanonicalOptionContent(baseSnapshot.optionContent, payload, source);

  return next;
}
