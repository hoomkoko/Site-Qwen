export const OPTION_EDITOR_SECTIONS = [
  { id: 'option-setup', label: 'Option setup' },
  { id: 'meeting-point-pickup', label: 'Meeting point or pickup' },
  { id: 'availability-pricing', label: 'Availability & Pricing' },
  { id: 'cutoff', label: 'Cut-off' },
] as const;

export type OptionEditorSectionId = (typeof OPTION_EDITOR_SECTIONS)[number]['id'];

export const OPTION_EDITOR_SECTION_LABELS: Record<OptionEditorSectionId, string> =
  Object.fromEntries(
    OPTION_EDITOR_SECTIONS.map((section) => [section.id, section.label])
  ) as Record<OptionEditorSectionId, string>;

export function normalizeOptionEditorSectionId(
  value: string | null | undefined
): OptionEditorSectionId {
  if (!value) return 'option-setup';
  return OPTION_EDITOR_SECTIONS.some((section) => section.id === value)
    ? (value as OptionEditorSectionId)
    : 'option-setup';
}
