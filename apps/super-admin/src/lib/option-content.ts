export interface ResolvedOptionContent {
  raw: Record<string, unknown> | null;
  identity: Record<string, unknown> | null;
  merchandising: Record<string, unknown> | null;
  pricing: Record<string, unknown> | null;
  operations: Record<string, unknown> | null;
  guestExperience: Record<string, unknown> | null;
  release: Record<string, unknown> | null;
  policyMeta: Record<string, unknown> | null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function mergeRecords(
  ...records: Array<Record<string, unknown> | null>
): Record<string, unknown> | null {
  const merged = Object.assign({}, ...records.filter(Boolean));
  return Object.keys(merged).length > 0 ? merged : null;
}

function pickRecordFields(
  source: Record<string, unknown> | null,
  fields: string[]
): Record<string, unknown> | null {
  if (!source) return null;

  const entries = fields
    .filter((field) => field in source)
    .map((field) => [field, source[field]] as const);

  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

export function asOptionContentRecord(value: unknown): Record<string, unknown> | null {
  return asRecord(value);
}

export function resolveOptionContent(value: unknown): ResolvedOptionContent {
  const raw = asRecord(value);
  const legacySellableSummary = asRecord(raw?.sellableSummary);
  const legacyLanguageGuide = asRecord(raw?.languageGuide);
  const legacyAddonsAndQuestions = asRecord(raw?.addonsAndQuestions);
  const canonicalIdentity = asRecord(raw?.identity);
  const canonicalMerchandising = asRecord(raw?.merchandising);
  const canonicalPricing = asRecord(raw?.pricing);
  const canonicalOperations = asRecord(raw?.operations);
  const canonicalGuestExperience = asRecord(raw?.guestExperience);
  const canonicalRelease = asRecord(raw?.release);
  const canonicalPolicyMeta = asRecord(raw?.policy);
  const legacyMerchandisingFromAddonsAndQuestions = pickRecordFields(legacyAddonsAndQuestions, [
    'ctaCopy',
  ]);
  const legacyGuestExperienceFromAddonsAndQuestions = pickRecordFields(legacyAddonsAndQuestions, [
    'addons',
    'requiredQuestions',
    'conditionalQuestions',
  ]);

  return {
    raw,
    identity: mergeRecords(canonicalIdentity),
    merchandising: mergeRecords(
      legacySellableSummary,
      legacyMerchandisingFromAddonsAndQuestions,
      canonicalMerchandising
    ),
    pricing: mergeRecords(canonicalPricing),
    operations: mergeRecords(canonicalOperations),
    guestExperience: mergeRecords(
      legacyLanguageGuide,
      legacyGuestExperienceFromAddonsAndQuestions,
      canonicalGuestExperience
    ),
    release: mergeRecords(canonicalRelease),
    policyMeta: mergeRecords(canonicalPolicyMeta),
  };
}
