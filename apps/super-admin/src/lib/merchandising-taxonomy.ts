// ─── Merchandising Taxonomy ──────────────────────────────────────────────────
// Controlled badge, tag, and label presets for SeaLand tours.
// All storefront-facing badges and labels should come from these lists
// to ensure consistent presentation and OTA compatibility.

// ── Primary badge presets ────────────────────────────────────────────────────
// Used for the `badge` field on tour cards and listing pages.
export const BADGE_PRESETS = [
  'Best Seller',
  'New',
  'Top Rated',
  'Likely to Sell Out',
  'Special Offer',
  'Limited Availability',
  'Exclusive',
  'Premium Experience',
  'Family Friendly',
  'Group Discount',
  'Early Bird',
  'Last Minute Deal',
  'Seasonal',
  'Award Winner',
] as const;

export type BadgePreset = (typeof BADGE_PRESETS)[number];

// ── Secondary tag presets ────────────────────────────────────────────────────
// Used for the `customTag` field — secondary visual labels on cards.
export const TAG_PRESETS = [
  'Popular',
  'Recommended',
  "Editor's Pick",
  'Must-Do',
  'Hidden Gem',
  'Bucket List',
  'Trending',
  'Local Favorite',
  'Skip the Line',
  'Instant Confirmation',
  'Free Cancellation',
  'Sunset Experience',
  'Morning Tour',
  'Night Tour',
  'Full Day',
  'Half Day',
  'Private Available',
  'Small Group',
  'VIP Access',
] as const;

export type TagPreset = (typeof TAG_PRESETS)[number];

// ── Marketing badge presets ──────────────────────────────────────────────────
// Used in `tourContent.summary.marketingBadges` — promotional labels
// displayed on the PDP and booking flow.
export const MARKETING_BADGE_PRESETS = [
  'Free cancellation',
  'Instant confirmation',
  'Mobile ticket',
  'Skip the line',
  'Hotel pickup',
  'Audio guide included',
  'Live guide',
  'Small group',
  'Private tour available',
  'Best price guaranteed',
  'Reserve now & pay later',
  'Duration: flexible',
  'Wheelchair accessible',
  'Child friendly',
  'All-inclusive',
  'Food & drinks included',
  'Transfer included',
  'Equipment provided',
  'Photo package',
  'Professional guide',
] as const;

export type MarketingBadgePreset = (typeof MARKETING_BADGE_PRESETS)[number];

// ── Trust label presets ──────────────────────────────────────────────────────
// Used in `tourContent.summary.trustLabels` — trust signals shown
// next to booking buttons and price.
export const TRUST_LABEL_PRESETS = [
  'Free cancellation available',
  'Instant booking confirmation',
  'Verified operator',
  'Licensed & insured',
  'Secure payment',
  'Best price guarantee',
  'No hidden fees',
  'Flexible rescheduling',
  'Experienced guides',
  'Safety certified',
  'Customer support 24/7',
  'Official partner',
  'Money-back guarantee',
  'Eco-friendly certified',
  'COVID-19 safety measures',
] as const;

export type TrustLabelPreset = (typeof TRUST_LABEL_PRESETS)[number];

// ── Cancellation label presets ───────────────────────────────────────────────
// Used in `tourContent.aboutActivity.cancellation`.
export const CANCELLATION_LABEL_PRESETS = [
  'Free cancellation up to 24 hours before',
  'Free cancellation up to 48 hours before',
  'Free cancellation up to 72 hours before',
  'Free cancellation anytime',
  'Non-refundable',
  'Partial refund up to 24 hours before',
  'Partial refund up to 48 hours before',
  'Free rescheduling, no refund',
  'Weather-dependent cancellation',
] as const;

export type CancellationLabelPreset = (typeof CANCELLATION_LABEL_PRESETS)[number];

// ── Ticket type label presets ────────────────────────────────────────────────
// Used in `tourContent.aboutActivity.ticketType`.
export const TICKET_TYPE_PRESETS = [
  'Mobile ticket',
  'Paper ticket',
  'Print at home',
  'Pick up at venue',
  'E-voucher',
  'Wristband',
  'QR code entry',
] as const;

export type TicketTypePreset = (typeof TICKET_TYPE_PRESETS)[number];

// ── Confirmation label presets ───────────────────────────────────────────────
// Used in `tourContent.aboutActivity.confirmation`.
export const CONFIRMATION_LABEL_PRESETS = [
  'Instant confirmation',
  'Confirmation within 24 hours',
  'Confirmation within 48 hours',
  'Manual confirmation required',
] as const;

export type ConfirmationLabelPreset = (typeof CONFIRMATION_LABEL_PRESETS)[number];

// ── Pickup label presets ─────────────────────────────────────────────────────
// Used in `tourContent.aboutActivity.pickup`.
export const PICKUP_LABEL_PRESETS = [
  'Hotel pickup available',
  'Hotel pickup included',
  'Airport pickup available',
  'Port pickup available',
  'Central meeting point only',
  'Pickup from select locations',
  'No pickup — meet at venue',
] as const;

export type PickupLabelPreset = (typeof PICKUP_LABEL_PRESETS)[number];

// ── Accessibility label presets ──────────────────────────────────────────────
// Used in `tourContent.aboutActivity.accessibility`.
export const ACCESSIBILITY_LABEL_PRESETS = [
  'Wheelchair accessible',
  'Stroller accessible',
  'Service animals allowed',
  'Near public transportation',
  'Limited mobility friendly',
  'Not wheelchair accessible',
  'Moderate physical fitness required',
  'High physical fitness required',
] as const;

export type AccessibilityLabelPreset = (typeof ACCESSIBILITY_LABEL_PRESETS)[number];

// ── Listing posture presets ──────────────────────────────────────────────────
// Controls where and how the tour appears on the storefront.
export const LISTING_POSTURE_PRESETS = [
  'standard',
  'hero-banner',
  'featured-card',
  'category-highlight',
  'seasonal-spotlight',
  'collection-member',
] as const;

export type ListingPosture = (typeof LISTING_POSTURE_PRESETS)[number];

export const LISTING_POSTURE_LABELS: Record<ListingPosture, string> = {
  standard: 'Standard listing',
  'hero-banner': 'Hero banner placement',
  'featured-card': 'Featured card on homepage',
  'category-highlight': 'Category page highlight',
  'seasonal-spotlight': 'Seasonal spotlight',
  'collection-member': 'Collection member',
};

// ── Validation helpers ───────────────────────────────────────────────────────

export function isKnownBadge(value: string): value is BadgePreset {
  return (BADGE_PRESETS as readonly string[]).includes(value);
}

export function isKnownTag(value: string): value is TagPreset {
  return (TAG_PRESETS as readonly string[]).includes(value);
}

export function isKnownMarketingBadge(value: string): value is MarketingBadgePreset {
  return (MARKETING_BADGE_PRESETS as readonly string[]).includes(value);
}

export function isKnownTrustLabel(value: string): value is TrustLabelPreset {
  return (TRUST_LABEL_PRESETS as readonly string[]).includes(value);
}

export function classifyBadgeValues(values: string[]): {
  known: string[];
  custom: string[];
} {
  const known: string[] = [];
  const custom: string[] = [];
  for (const v of values) {
    if (isKnownMarketingBadge(v)) known.push(v);
    else custom.push(v);
  }
  return { known, custom };
}

export function classifyTrustLabels(values: string[]): {
  known: string[];
  custom: string[];
} {
  const known: string[] = [];
  const custom: string[] = [];
  for (const v of values) {
    if (isKnownTrustLabel(v)) known.push(v);
    else custom.push(v);
  }
  return { known, custom };
}
