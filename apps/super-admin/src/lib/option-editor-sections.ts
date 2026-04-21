export const OPTION_EDITOR_SECTIONS = [
  { id: 'option-setup', label: 'Option setup' },
  { id: 'meeting-point-pickup', label: 'Meeting point or pickup' },
  { id: 'connectivity-settings', label: 'Connectivity settings' },
  { id: 'availability-pricing', label: 'Availability & Pricing' },
  { id: 'cutoff', label: 'Cut-off' },
] as const;

export type OptionEditorSectionId = (typeof OPTION_EDITOR_SECTIONS)[number]['id'];

export const OPTION_EDITOR_SECTION_LABELS: Record<OptionEditorSectionId, string> =
  Object.fromEntries(
    OPTION_EDITOR_SECTIONS.map((section) => [section.id, section.label])
  ) as Record<OptionEditorSectionId, string>;

const LEGACY_OPTION_SECTION_MAP = {
  identity: 'option-setup',
  'pricing-basis-traveler-types': 'option-setup',
  languages: 'option-setup',
  'meeting-pickup': 'meeting-point-pickup',
  'booking-questions': 'connectivity-settings',
  'scheduling-date-plans': 'availability-pricing',
  'time-slots': 'availability-pricing',
  'pricing-tiers-date-pricing': 'availability-pricing',
  'add-ons': 'availability-pricing',
  policy: 'cutoff',
} as const satisfies Record<string, OptionEditorSectionId>;

export function normalizeOptionEditorSectionId(
  value: string | null | undefined
): OptionEditorSectionId {
  if (!value) return 'option-setup';
  if (value in LEGACY_OPTION_SECTION_MAP) {
    return LEGACY_OPTION_SECTION_MAP[value as keyof typeof LEGACY_OPTION_SECTION_MAP];
  }
  return OPTION_EDITOR_SECTIONS.some((section) => section.id === value)
    ? (value as OptionEditorSectionId)
    : 'option-setup';
}
