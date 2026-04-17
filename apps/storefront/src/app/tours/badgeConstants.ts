export const BADGE_LABELS = {
  urgency: {
    likelyToSellOut: 'Likely to sell out',
  },
  trust: {
    topRated: 'Top rated',
  },
  merchandising: {
    bestSeller: 'Best seller',
    premium: 'Premium',
    private: 'Private',
  },
  facts: {
    pickupAvailable: 'Pickup available',
    meetAtStartingPoint: 'Meet at starting point',
    meetUpOrPickup: 'Meet-up or pickup',
    privateTransfer: 'Private transfer',
    privateGroup: 'Private group',
    freeCancellation: 'Free cancellation',
    instantConfirmation: 'Instant confirmation',
    mobileTicket: 'Mobile ticket',
  },
} as const;

export type BadgeVariant = 'teal' | 'coral' | 'sunset' | 'dark';

export const BADGE_VARIANT_MAP: Record<string, BadgeVariant> = {
  premium: 'dark',
  vip: 'dark',
  private: 'dark',
  popular: 'sunset',
  seller: 'sunset',
  top: 'sunset',
  daily: 'teal',
  inclusive: 'teal',
  sunset: 'sunset',
  dinner: 'coral',
  night: 'coral',
};
