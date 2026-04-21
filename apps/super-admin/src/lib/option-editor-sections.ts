export const OPTION_EDITOR_SECTIONS = [
  { id: 'identity', label: 'Identity' },
  { id: 'pricing-basis-traveler-types', label: 'Pricing Basis & Traveler Types' },
  { id: 'scheduling-date-plans', label: 'Scheduling & Date Plans' },
  { id: 'time-slots', label: 'Time Slots' },
  { id: 'pricing-tiers-date-pricing', label: 'Pricing Tiers & Date-Based Pricing' },
  { id: 'languages', label: 'Languages' },
  { id: 'meeting-pickup', label: 'Meeting / Pickup' },
  { id: 'booking-questions', label: 'Booking Questions' },
  { id: 'add-ons', label: 'Add-ons' },
  { id: 'policy', label: 'Policy' },
] as const;

export type OptionEditorSectionId = (typeof OPTION_EDITOR_SECTIONS)[number]['id'];

export const OPTION_EDITOR_SECTION_LABELS: Record<OptionEditorSectionId, string> =
  Object.fromEntries(
    OPTION_EDITOR_SECTIONS.map((section) => [section.id, section.label])
  ) as Record<OptionEditorSectionId, string>;
