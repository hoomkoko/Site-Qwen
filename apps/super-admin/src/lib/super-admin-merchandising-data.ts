import type {
  AdminHomepageDestinationRecord,
  AdminHomepageResponse,
  AdminReviewRecord,
  AdminReviewsResponse,
} from '@sealand/admin-sdk';

import {
  fetchAdminGateway,
  getStorefrontPublicBaseUrl,
  resolveStorefrontAssetUrl,
} from './admin-gateway';
import { listSuperAdminTours, type SuperAdminTourRecord } from './super-admin-data';

export type HomepageReadinessState = 'ready' | 'warning' | 'blocked';

export interface HomepageReadinessSection {
  key: 'hero' | 'seo' | 'featured-tours' | 'social-proof' | 'destinations';
  label: string;
  status: HomepageReadinessState;
  summary: string;
  blockers: string[];
  warnings: string[];
}

export interface HomepageReviewCandidate {
  id: string;
  userName: string;
  tourTitle: string;
  rating: number;
  createdLabel: string;
  sourceLabel: string;
  excerpt: string;
  isSelected: boolean;
}

export interface HomepageDestinationRow {
  id: string;
  name: string;
  slug: string;
  isVisible: boolean;
}

export interface HomepageMerchandisingWorkspace {
  homepage: AdminHomepageResponse;
  draftHero: NonNullable<AdminHomepageResponse['draftSnapshot']>['hero'];
  liveHero: NonNullable<AdminHomepageResponse['liveSnapshot']>['hero'];
  featuredTourCandidates: Array<
    SuperAdminTourRecord & {
      isSelected: boolean;
    }
  >;
  featuredReviewCandidates: HomepageReviewCandidate[];
  destinations: HomepageDestinationRow[];
  readiness: {
    status: HomepageReadinessState;
    blockers: string[];
    warnings: string[];
    sections: HomepageReadinessSection[];
  };
  pendingChanges: string[];
  previewUrls: {
    draft: string;
    live: string;
  };
}

function summarizeSection(
  label: string,
  key: HomepageReadinessSection['key'],
  blockers: string[],
  warnings: string[],
  fallbackSummary: string
): HomepageReadinessSection {
  const status: HomepageReadinessState = blockers.length
    ? 'blocked'
    : warnings.length
      ? 'warning'
      : 'ready';

  return {
    key,
    label,
    status,
    summary: blockers[0] || warnings[0] || fallbackSummary,
    blockers,
    warnings,
  };
}

function formatCreatedLabel(value?: string | null) {
  if (!value) {
    return 'Recently';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Recently';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

function evaluateHomepageReadiness(homepage: AdminHomepageResponse) {
  const snapshot = homepage.draftSnapshot ?? homepage.liveSnapshot;
  const draftDocument = homepage.draft ?? homepage;

  const heroBlockers: string[] = [];
  const heroWarnings: string[] = [];
  const seoWarnings: string[] = [];
  const tourBlockers: string[] = [];
  const tourWarnings: string[] = [];
  const reviewWarnings: string[] = [];
  const destinationBlockers: string[] = [];
  const destinationWarnings: string[] = [];

  const heroTitle = snapshot?.hero.title.trim() ?? '';
  const heroSubtitle = snapshot?.hero.subtitle.trim() ?? '';
  const metaTitle = snapshot?.hero.metaTitle?.trim() || '';
  const metaDescription = snapshot?.hero.metaDescription?.trim() || '';
  const customImageCount =
    snapshot?.hero.imageUrls.filter((value) => value.trim().length > 0).length ?? 0;
  const heroVideoUrl = snapshot?.hero.videoUrl?.trim() || '';
  const featuredTourCount = snapshot?.featuredTourIds.length ?? 0;
  const featuredReviewCount = snapshot?.featuredReviewIds.length ?? 0;
  const orderedDestinationCount = snapshot?.destinationOrderIds.length ?? 0;
  const visibleDestinationCount = snapshot?.visibleDestinationIds.length ?? 0;
  const blocks = Array.isArray(snapshot?.blocks) ? snapshot.blocks : [];
  const visibleBlocks = blocks.filter((block) => block?.isVisible !== false);
  const hasVisibleHeroBlock = visibleBlocks.some((block) => block.type === 'hero');
  const similarRules =
    snapshot?.similarExperienceRules && typeof snapshot.similarExperienceRules === 'object'
      ? snapshot.similarExperienceRules
      : null;
  const fallbackMode =
    similarRules && typeof similarRules.fallbackMode === 'string'
      ? similarRules.fallbackMode
      : null;
  const manualTourIds =
    similarRules && Array.isArray(similarRules.manualTourIds)
      ? similarRules.manualTourIds.filter((item): item is string => typeof item === 'string')
      : [];
  const inactiveTourCount =
    draftDocument.featuredTours.filter((tour) => (tour.status || '').toLowerCase() !== 'active')
      .length ?? 0;

  if (!heroTitle) {
    heroBlockers.push('Add a homepage hero title before publishing.');
  }

  if (!heroSubtitle) {
    heroWarnings.push('Add a hero subtitle so the homepage value proposition is clear.');
  }

  if (snapshot?.hero.imageMode === 'custom' && customImageCount === 0) {
    heroBlockers.push('Choose at least one custom hero image or switch back to gallery mode.');
  }

  if (snapshot?.hero.imageMode === 'category' && !snapshot.hero.galleryCategory.trim()) {
    heroBlockers.push('Choose a gallery category for the hero auto-rotation.');
  }

  if (snapshot?.hero.imageMode === 'video' && !heroVideoUrl) {
    heroBlockers.push('Add a hero video URL before publishing in video mode.');
  }

  if (snapshot?.hero.imageMode === 'video' && heroVideoUrl) {
    try {
      new URL(heroVideoUrl);
    } catch {
      heroBlockers.push('Hero video URL must be a valid absolute URL.');
    }
  }

  if (!metaTitle) {
    seoWarnings.push('Add a meta title so the homepage has a dedicated search title.');
  } else if (metaTitle.length > 70) {
    seoWarnings.push('Shorten the meta title so it is less likely to truncate in search results.');
  }

  if (!metaDescription) {
    seoWarnings.push('Add a meta description for search and social previews.');
  } else if (metaDescription.length < 110 || metaDescription.length > 170) {
    seoWarnings.push('Keep the meta description close to 110-170 characters for cleaner previews.');
  }

  if (snapshot?.hero.previewState === 'draft') {
    seoWarnings.push('Preview state is set to draft; switch it back to live when review is done.');
  }

  if (featuredTourCount === 0) {
    tourBlockers.push('Select at least one featured tour for the homepage.');
  }

  if (inactiveTourCount > 0) {
    tourWarnings.push(
      `${inactiveTourCount} featured ${inactiveTourCount === 1 ? 'tour is' : 'tours are'} not active.`
    );
  }

  if (featuredTourCount > 0 && featuredTourCount < 3) {
    tourWarnings.push('Consider featuring at least three tours for a stronger homepage lineup.');
  }

  if (featuredReviewCount === 0) {
    reviewWarnings.push('Select at least one featured review to keep social proof visible.');
  }
  if (fallbackMode === 'manual' && manualTourIds.length === 0) {
    reviewWarnings.push(
      'Manual similar-experience fallback is enabled but no manual tour ids are configured.'
    );
  }

  if (orderedDestinationCount === 0) {
    destinationBlockers.push('Add destinations to the homepage ordering before publishing.');
  }

  if (visibleDestinationCount === 0) {
    destinationBlockers.push('At least one homepage destination must remain visible.');
  } else if (visibleDestinationCount < 3) {
    destinationWarnings.push(
      'Consider keeping at least three destinations visible for stronger discovery depth.'
    );
  }

  if (blocks.length === 0) {
    heroBlockers.push('Homepage needs at least one configured block.');
  }

  if (visibleBlocks.length === 0) {
    heroBlockers.push('At least one homepage block must remain visible.');
  }

  if (!hasVisibleHeroBlock) {
    heroWarnings.push(
      'Add a visible hero block so the storefront opens with a clear lead section.'
    );
  }

  const sections = [
    summarizeSection('Hero', 'hero', heroBlockers, heroWarnings, 'Hero content is launch-ready.'),
    summarizeSection('SEO & Preview', 'seo', [], seoWarnings, 'SEO metadata is in a good range.'),
    summarizeSection(
      'Featured Tours',
      'featured-tours',
      tourBlockers,
      tourWarnings,
      'Featured tour lineup is ready.'
    ),
    summarizeSection(
      'Social Proof',
      'social-proof',
      [],
      reviewWarnings,
      'Featured reviews are ready.'
    ),
    summarizeSection(
      'Destinations',
      'destinations',
      destinationBlockers,
      destinationWarnings,
      'Destination ordering is ready.'
    ),
  ] satisfies HomepageReadinessSection[];

  const blockers = sections.flatMap((section) => section.blockers);
  const warnings = sections.flatMap((section) => section.warnings);

  const status: HomepageReadinessState = blockers.length
    ? 'blocked'
    : warnings.length
      ? 'warning'
      : 'ready';

  return {
    status,
    blockers,
    warnings,
    sections,
  };
}

function buildPendingChanges(homepage: AdminHomepageResponse) {
  const live = homepage.liveSnapshot ?? homepage.draftSnapshot;
  const draft = homepage.draftSnapshot ?? homepage.liveSnapshot;

  if (!live || !draft) {
    return [];
  }

  return [
    JSON.stringify(live.hero) !== JSON.stringify(draft.hero) ? 'Hero package updated' : null,
    JSON.stringify(live.featuredTourIds) !== JSON.stringify(draft.featuredTourIds)
      ? 'Featured tour lineup changed'
      : null,
    JSON.stringify(live.featuredReviewIds) !== JSON.stringify(draft.featuredReviewIds)
      ? 'Featured review lineup changed'
      : null,
    JSON.stringify(live.destinationOrderIds) !== JSON.stringify(draft.destinationOrderIds) ||
    JSON.stringify(live.visibleDestinationIds) !== JSON.stringify(draft.visibleDestinationIds)
      ? 'Destination visibility adjusted'
      : null,
    JSON.stringify(live.similarExperienceRules ?? null) !==
    JSON.stringify(draft.similarExperienceRules ?? null)
      ? 'Similar-experience rules adjusted'
      : null,
    JSON.stringify(live.blocks ?? []) !== JSON.stringify(draft.blocks ?? [])
      ? 'Homepage block layout changed'
      : null,
  ].filter((item): item is string => Boolean(item));
}

function mapDestinationRows(destinations: AdminHomepageDestinationRecord[]) {
  return destinations.map((destination) => ({
    id: destination.id,
    name: destination.name,
    slug: destination.slug,
    isVisible: Boolean(destination.isVisible),
  }));
}

function mapReviewCandidates(homepage: AdminHomepageResponse, reviews: AdminReviewRecord[]) {
  const draft = homepage.draft ?? homepage;
  const selected = new Set(homepage.draftSnapshot?.featuredReviewIds ?? []);
  const reviewMap = new Map<string, AdminReviewRecord>();

  draft.featuredReviews.forEach((review) => {
    reviewMap.set(review.id, review);
  });

  reviews.forEach((review) => {
    if (!reviewMap.has(review.id)) {
      reviewMap.set(review.id, review);
    }
  });

  return [...reviewMap.values()]
    .map((review) => ({
      id: review.id,
      userName: review.user?.name?.trim() || 'Verified traveler',
      tourTitle: review.tour?.title?.trim() || 'Homepage social proof',
      rating: Math.max(0, Math.min(5, Math.round(review.overallRating ?? 0))),
      createdLabel: formatCreatedLabel(review.createdAt),
      sourceLabel: review.sourceLabel?.trim() || (review.verified ? 'Verified booking' : 'Review'),
      excerpt: review.content?.trim() || review.title?.trim() || 'No review excerpt available.',
      isSelected: selected.has(review.id),
    }))
    .sort((left, right) => Number(right.isSelected) - Number(left.isSelected));
}

function resolvePreviewState(candidate: string | undefined, fallback: 'draft' | 'live') {
  if (!candidate) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, 'https://preview.sealand.local');
    return parsed.searchParams.get('state') === 'draft' ? 'draft' : 'live';
  } catch {
    return fallback;
  }
}

function buildStorefrontHomepagePreviewUrl(
  candidate: string | undefined,
  fallback: 'draft' | 'live'
) {
  const url = new URL('/preview/homepage', `${getStorefrontPublicBaseUrl()}/`);
  url.searchParams.set('state', resolvePreviewState(candidate, fallback));
  return url.toString();
}

export async function getHomepageMerchandisingWorkspace(): Promise<HomepageMerchandisingWorkspace> {
  const [homepage, tours, reviewResponse] = await Promise.all([
    fetchAdminGateway<AdminHomepageResponse>('/api/admin/homepage'),
    listSuperAdminTours(),
    fetchAdminGateway<AdminReviewsResponse>(
      '/api/admin/reviews?limit=12&page=1&status=approved&verified=true'
    ),
  ]);

  const selectedTourIds = new Set(homepage.draftSnapshot?.featuredTourIds ?? []);
  const destinations = mapDestinationRows((homepage.draft ?? homepage).destinations);
  const readiness = evaluateHomepageReadiness(homepage);

  const rawDraftHero = homepage.draftSnapshot?.hero ?? homepage.hero;
  const rawLiveHero = homepage.liveSnapshot?.hero ?? homepage.hero;

  return {
    homepage,
    draftHero: {
      ...rawDraftHero,
      imageUrls: rawDraftHero.imageUrls.map((u) => resolveStorefrontAssetUrl(u)),
    },
    liveHero: {
      ...rawLiveHero,
      imageUrls: rawLiveHero.imageUrls.map((u) => resolveStorefrontAssetUrl(u)),
    },
    featuredTourCandidates: [...tours]
      .map((tour) => ({
        ...tour,
        isSelected: selectedTourIds.has(tour.id),
      }))
      .sort((left, right) => Number(right.isSelected) - Number(left.isSelected)),
    featuredReviewCandidates: mapReviewCandidates(homepage, reviewResponse.reviews),
    destinations,
    readiness,
    pendingChanges: buildPendingChanges(homepage),
    previewUrls: {
      draft: buildStorefrontHomepagePreviewUrl(homepage.previewUrls?.draft, 'draft'),
      live: buildStorefrontHomepagePreviewUrl(homepage.previewUrls?.live, 'live'),
    },
  };
}
