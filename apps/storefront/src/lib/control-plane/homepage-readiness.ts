import type { AdminHomepageDocument, AdminHomepageSnapshot } from '@sealand/admin-sdk';

type HomepageSource = Pick<
  AdminHomepageSnapshot,
  'hero' | 'featuredTourIds' | 'featuredReviewIds' | 'destinationOrderIds' | 'visibleDestinationIds'
> &
  Partial<Pick<AdminHomepageDocument, 'featuredTours' | 'featuredReviews' | 'destinations'>>;

export type HomepageReadinessState = 'ready' | 'warning' | 'blocked';

export type HomepageReadinessSection = {
  key: 'hero' | 'seo' | 'featured-tours' | 'social-proof' | 'destinations';
  label: string;
  status: HomepageReadinessState;
  summary: string;
  blockers: string[];
  warnings: string[];
};

export type HomepageReadinessReport = {
  status: HomepageReadinessState;
  blockers: string[];
  warnings: string[];
  sections: HomepageReadinessSection[];
};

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

export function evaluateHomepageReadiness(source: HomepageSource): HomepageReadinessReport {
  const heroBlockers: string[] = [];
  const heroWarnings: string[] = [];
  const seoWarnings: string[] = [];
  const tourBlockers: string[] = [];
  const tourWarnings: string[] = [];
  const reviewWarnings: string[] = [];
  const destinationBlockers: string[] = [];
  const destinationWarnings: string[] = [];

  const heroTitle = source.hero.title.trim();
  const heroSubtitle = source.hero.subtitle.trim();
  const metaTitle = source.hero.metaTitle?.trim() || '';
  const metaDescription = source.hero.metaDescription?.trim() || '';
  const customImageCount = source.hero.imageUrls.filter((value) => value.trim().length > 0).length;
  const heroVideoUrl = source.hero.videoUrl?.trim() || '';
  const featuredTourCount = source.featuredTourIds.length;
  const featuredReviewCount = source.featuredReviewIds.length;
  const orderedDestinationCount = source.destinationOrderIds.length;
  const visibleDestinationCount = source.visibleDestinationIds.length;
  const inactiveTourCount =
    source.featuredTours?.filter((tour) => (tour.status || '').toLowerCase() !== 'active').length ??
    0;

  if (!heroTitle) {
    heroBlockers.push('Add a homepage hero title before publishing.');
  }

  if (!heroSubtitle) {
    heroWarnings.push('Add a hero subtitle so the homepage value proposition is clear.');
  }

  if (source.hero.imageMode === 'custom' && customImageCount === 0) {
    heroBlockers.push('Choose at least one custom hero image or switch back to gallery mode.');
  }

  if (source.hero.imageMode === 'category' && !source.hero.galleryCategory.trim()) {
    heroBlockers.push('Choose a gallery category for the hero auto-rotation.');
  }

  if (source.hero.imageMode === 'video' && !heroVideoUrl) {
    heroBlockers.push('Add a hero video URL before publishing in video mode.');
  }

  if (source.hero.imageMode === 'video' && heroVideoUrl) {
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

  if (source.hero.previewState === 'draft') {
    seoWarnings.push(
      'Preview state is set to draft; switch it back to live when release review is done.'
    );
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

  if (orderedDestinationCount === 0) {
    destinationBlockers.push('Add destinations to the homepage ordering before publishing.');
  }

  if (visibleDestinationCount === 0) {
    destinationBlockers.push('At least one homepage destination must remain visible.');
  } else if (visibleDestinationCount < 3) {
    destinationWarnings.push(
      'Consider keeping at least three destinations visible for discovery depth.'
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

  return {
    status: blockers.length ? 'blocked' : warnings.length ? 'warning' : 'ready',
    blockers,
    warnings,
    sections,
  };
}
