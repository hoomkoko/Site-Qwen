import type { AdminHomepageHeroConfig, ApiDestination, ApiLocation } from '@/lib/api-client';
import type { Block, PostData } from '@/features/admin/posts/components/editor/post-editor-config';
import type { PostDiagnostics } from '@/features/admin/posts/components/editor/post-editor-diagnostics';
import { slugifyPostTitle } from '@/features/admin/posts/components/editor/post-editor-config';

export type AdminEntityCompletenessStatus = 'ready' | 'warning' | 'blocked';

type CompletenessImportance = 'critical' | 'recommended';

type CompletenessCheck = {
  label: string;
  complete: boolean;
  importance: CompletenessImportance;
  whenIncomplete?: string;
};

export type AdminEntityCompletenessReport = {
  status: AdminEntityCompletenessStatus;
  score: number;
  requiredTotal: number;
  requiredComplete: number;
  recommendedTotal: number;
  recommendedComplete: number;
  missingCriticalFields: string[];
  missingRecommendedFields: string[];
  summary: string;
  checks: CompletenessCheck[];
};

function isFilled(value: string | null | undefined) {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasCanonicalUrl(value: string) {
  if (!value.trim()) {
    return true;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function buildCompletenessReport(
  checks: CompletenessCheck[],
  readySummary: string
): AdminEntityCompletenessReport {
  const criticalChecks = checks.filter((check) => check.importance === 'critical');
  const recommendedChecks = checks.filter((check) => check.importance === 'recommended');
  const requiredComplete = criticalChecks.filter((check) => check.complete).length;
  const recommendedComplete = recommendedChecks.filter((check) => check.complete).length;
  const missingCriticalFields = criticalChecks
    .filter((check) => !check.complete)
    .map((check) => check.whenIncomplete || check.label);
  const missingRecommendedFields = recommendedChecks
    .filter((check) => !check.complete)
    .map((check) => check.whenIncomplete || check.label);

  const weightedComplete = requiredComplete * 2 + recommendedComplete;
  const weightedTotal = criticalChecks.length * 2 + recommendedChecks.length;
  const score = weightedTotal === 0 ? 100 : Math.round((weightedComplete / weightedTotal) * 100);

  return {
    status: missingCriticalFields.length
      ? 'blocked'
      : missingRecommendedFields.length
        ? 'warning'
        : 'ready',
    score,
    requiredTotal: criticalChecks.length,
    requiredComplete,
    recommendedTotal: recommendedChecks.length,
    recommendedComplete,
    missingCriticalFields,
    missingRecommendedFields,
    summary: missingCriticalFields[0] || missingRecommendedFields[0] || readySummary,
    checks,
  };
}

export function evaluateHomepageCompleteness(source: {
  hero: AdminHomepageHeroConfig;
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
  featuredTours?: Array<{ status?: string | null }>;
}) {
  const customImageCount = source.hero.imageUrls.filter((value) => value.trim().length > 0).length;
  const heroVideoUrl = source.hero.videoUrl?.trim() || '';
  const metaDescriptionLength = source.hero.metaDescription?.trim().length ?? 0;
  const inactiveFeaturedTours =
    source.featuredTours?.filter((tour) => (tour.status || '').toLowerCase() !== 'active').length ??
    0;

  return buildCompletenessReport(
    [
      {
        label: 'Hero title',
        complete: isFilled(source.hero.title),
        importance: 'critical',
        whenIncomplete: 'Add a homepage hero title',
      },
      {
        label: 'Hero media configuration',
        complete:
          source.hero.imageMode === 'custom'
            ? customImageCount > 0
            : source.hero.imageMode === 'video'
              ? isFilled(heroVideoUrl)
              : isFilled(source.hero.galleryCategory),
        importance: 'critical',
        whenIncomplete:
          source.hero.imageMode === 'custom'
            ? 'Choose at least one custom hero image'
            : source.hero.imageMode === 'video'
              ? 'Add a hero video URL'
              : 'Choose a hero gallery category',
      },
      {
        label: 'Featured tours',
        complete: source.featuredTourIds.length > 0,
        importance: 'critical',
        whenIncomplete: 'Select at least one featured tour',
      },
      {
        label: 'Destination ordering',
        complete: source.destinationOrderIds.length > 0,
        importance: 'critical',
        whenIncomplete: 'Add destinations to the homepage ordering',
      },
      {
        label: 'Visible destinations',
        complete: source.visibleDestinationIds.length > 0,
        importance: 'critical',
        whenIncomplete: 'Keep at least one homepage destination visible',
      },
      {
        label: 'Hero subtitle',
        complete: isFilled(source.hero.subtitle),
        importance: 'recommended',
        whenIncomplete: 'Add a hero subtitle',
      },
      {
        label: 'Meta title',
        complete: isFilled(source.hero.metaTitle),
        importance: 'recommended',
        whenIncomplete: 'Add a homepage meta title',
      },
      {
        label: 'Meta description',
        complete: metaDescriptionLength >= 110 && metaDescriptionLength <= 170,
        importance: 'recommended',
        whenIncomplete: 'Keep the meta description close to 110-170 characters',
      },
      {
        label: 'Live preview mode',
        complete: source.hero.previewState !== 'draft',
        importance: 'recommended',
        whenIncomplete: 'Switch preview state back to live before release',
      },
      {
        label: 'Featured tour depth',
        complete: source.featuredTourIds.length >= 3,
        importance: 'recommended',
        whenIncomplete: 'Feature at least three tours',
      },
      {
        label: 'Featured reviews',
        complete: source.featuredReviewIds.length > 0,
        importance: 'recommended',
        whenIncomplete: 'Select at least one featured review',
      },
      {
        label: 'Discovery depth',
        complete: source.visibleDestinationIds.length >= 3,
        importance: 'recommended',
        whenIncomplete: 'Keep at least three destinations visible',
      },
      {
        label: 'Active featured tours',
        complete: inactiveFeaturedTours === 0,
        importance: 'recommended',
        whenIncomplete:
          inactiveFeaturedTours > 0
            ? `${inactiveFeaturedTours} featured ${inactiveFeaturedTours === 1 ? 'tour is' : 'tours are'} not active`
            : 'Keep featured tours active',
      },
    ],
    'Homepage release configuration is ready.'
  );
}

export function evaluatePostCompleteness(source: {
  post: PostData;
  blocks: Block[];
  diagnostics: PostDiagnostics;
}) {
  const trimmedSlug = source.post.slug.trim() || slugifyPostTitle(source.post.title);
  const metaDescriptionLength = source.post.meta_description.trim().length;

  return buildCompletenessReport(
    [
      {
        label: 'Post title',
        complete: isFilled(source.post.title),
        importance: 'critical',
        whenIncomplete: 'Add a post title',
      },
      {
        label: 'Public slug',
        complete: isFilled(trimmedSlug),
        importance: 'critical',
        whenIncomplete: 'Add a public slug',
      },
      {
        label: 'Content blocks',
        complete: source.blocks.length > 0,
        importance: 'critical',
        whenIncomplete: 'Add at least one content block',
      },
      {
        label: 'Blocking content issues',
        complete: source.diagnostics.publishErrors.length === 0,
        importance: 'critical',
        whenIncomplete:
          source.diagnostics.publishErrors[0] ||
          'Resolve blocking content issues before publishing',
      },
      {
        label: 'Categories',
        complete: source.post.categories.length > 0,
        importance: 'recommended',
        whenIncomplete: 'Add at least one category',
      },
      {
        label: 'Search description',
        complete: metaDescriptionLength >= 120 && metaDescriptionLength <= 160,
        importance: 'recommended',
        whenIncomplete: 'Keep the meta description close to 120-160 characters',
      },
      {
        label: 'Focus keyphrase',
        complete: isFilled(source.post.focus_keyphrase),
        importance: 'recommended',
        whenIncomplete: 'Add a focus keyphrase',
      },
      {
        label: 'Featured or Open Graph image',
        complete: isFilled(source.post.image) || isFilled(source.post.og_image),
        importance: 'recommended',
        whenIncomplete: 'Add a featured image or Open Graph image',
      },
      {
        label: 'Publish date',
        complete: isFilled(source.post.date),
        importance: 'recommended',
        whenIncomplete: 'Set a publish date',
      },
      {
        label: 'Canonical URL',
        complete: hasCanonicalUrl(source.post.canonical_url),
        importance: 'recommended',
        whenIncomplete: 'Use a valid absolute canonical URL',
      },
      {
        label: 'Content depth',
        complete: source.diagnostics.wordCount >= 450,
        importance: 'recommended',
        whenIncomplete: 'Expand the article to at least 450 words',
      },
    ],
    'Post is ready for editorial release.'
  );
}

export function evaluateLocationCompleteness(source: Partial<ApiLocation>) {
  const hasLatitude = source.latitude !== null && source.latitude !== undefined;
  const hasLongitude = source.longitude !== null && source.longitude !== undefined;

  return buildCompletenessReport(
    [
      {
        label: 'Location name',
        complete: isFilled(source.name),
        importance: 'critical',
        whenIncomplete: 'Add a location name',
      },
      {
        label: 'Public slug',
        complete: isFilled(source.slug),
        importance: 'critical',
        whenIncomplete: 'Set a location slug',
      },
      {
        label: 'Country or region',
        complete: isFilled(source.country),
        importance: 'critical',
        whenIncomplete: 'Add a country or region',
      },
      {
        label: 'Coordinate pair integrity',
        complete: hasLatitude === hasLongitude,
        importance: 'critical',
        whenIncomplete: 'Complete both latitude and longitude together',
      },
      {
        label: 'Hero image',
        complete: isFilled(source.image),
        importance: 'recommended',
        whenIncomplete: 'Add a hero image',
      },
      {
        label: 'Timezone',
        complete: isFilled(source.timezone),
        importance: 'recommended',
        whenIncomplete: 'Add an IANA timezone',
      },
      {
        label: 'Map coordinates',
        complete: hasLatitude && hasLongitude,
        importance: 'recommended',
        whenIncomplete: 'Add map coordinates',
      },
    ],
    'Location record is ready for launch use.'
  );
}

export function evaluateDestinationCompleteness(source: {
  destination: Partial<ApiDestination>;
  isHomepageDestination?: boolean;
}) {
  const isHomepageDestination = Boolean(source.isHomepageDestination);
  const orderIndex =
    typeof source.destination.orderIndex === 'number' ? source.destination.orderIndex : 0;

  return buildCompletenessReport(
    [
      {
        label: 'Destination name',
        complete: isFilled(source.destination.name),
        importance: 'critical',
        whenIncomplete: 'Add a destination name',
      },
      {
        label: 'Order index',
        complete: Number.isInteger(orderIndex) && orderIndex >= 0,
        importance: 'critical',
        whenIncomplete: 'Use a non-negative order index',
      },
      {
        label: 'Homepage hero image',
        complete: !isHomepageDestination || isFilled(source.destination.image),
        importance: 'critical',
        whenIncomplete: 'Homepage destinations need a hero image',
      },
      {
        label: 'Discovery image',
        complete: isFilled(source.destination.image),
        importance: 'recommended',
        whenIncomplete: 'Add a reusable discovery image',
      },
      {
        label: 'Experience count label',
        complete: isFilled(
          source.destination.tourCount !== null && source.destination.tourCount !== undefined
            ? String(source.destination.tourCount)
            : ''
        ),
        importance: 'recommended',
        whenIncomplete: 'Set an experience count label',
      },
      {
        label: 'Language key',
        complete: isFilled(source.destination.langKey),
        importance: 'recommended',
        whenIncomplete: 'Add a language key',
      },
    ],
    'Destination merchandising data is ready.'
  );
}
