export const OPTION_TRAVELER_CATEGORIES = [
  { id: 'adult', label: 'Adult', minAge: 18, maxAge: null },
  { id: 'child', label: 'Child', minAge: 4, maxAge: 17 },
  { id: 'infant', label: 'Infant', minAge: 0, maxAge: 3 },
  { id: 'senior', label: 'Senior', minAge: 65, maxAge: null },
  { id: 'youth', label: 'Youth', minAge: 13, maxAge: 17 },
] as const;

export type OptionTravelerCategoryId = (typeof OPTION_TRAVELER_CATEGORIES)[number]['id'];

export function isOptionTravelerCategoryId(value: string): value is OptionTravelerCategoryId {
  return OPTION_TRAVELER_CATEGORIES.some((category) => category.id === value);
}

export function getOptionTravelerCategory(value: string | null | undefined) {
  if (!value) return null;
  return OPTION_TRAVELER_CATEGORIES.find((category) => category.id === value) ?? null;
}

export function getOptionTravelerCategoryIds(value: unknown): OptionTravelerCategoryId[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => (typeof item === 'string' ? item.trim().toLowerCase() : ''))
    .filter(isOptionTravelerCategoryId)
    .filter((item, index, values) => values.indexOf(item) === index);
}
