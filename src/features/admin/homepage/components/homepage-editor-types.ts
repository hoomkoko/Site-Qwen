import type { AdminHomepageResponse } from '@/lib/api-client';

export type HomepageDraft = {
  hero: AdminHomepageResponse['hero'];
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
};
