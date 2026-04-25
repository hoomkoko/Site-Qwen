import type { Prisma, PrismaClient } from '@/generated/prisma';
import { prisma } from '@/lib/prisma';
import {
  filterActiveGalleryAssetUrls,
  sanitizeHomepageBlocksGalleryAssets,
} from '@/lib/gallery-backed-assets';
import { getDestinationSlugSource, normalizeDestinationSlug } from '@/lib/destinations';

const HERO_TITLE_KEY = 'hero_title';
const HERO_SUBTITLE_KEY = 'hero_subtitle';
const HERO_GALLERY_CATEGORY_KEY = 'hero_gallery_category';
const HERO_IMAGE_MODE_KEY = 'hero_image_mode';
const HERO_IMAGE_URLS_KEY = 'hero_image_urls';
const HERO_VIDEO_URL_KEY = 'hero_video_url';
const META_TITLE_KEY = 'homepage_meta_title';
const META_DESCRIPTION_KEY = 'homepage_meta_description';
const PREVIEW_STATE_KEY = 'homepage_preview_state';
const HIDDEN_DESTINATIONS_KEY = 'homepage_hidden_destination_ids';
const FEATURED_TOURS_KEY = 'homepage_featured_tour_ids';
const FEATURED_REVIEWS_KEY = 'homepage_featured_review_ids';
const SIMILAR_EXPERIENCE_RULES_KEY = 'homepage_similar_experience_rules';
const HOMEPAGE_BLOCKS_KEY = 'homepage_blocks';
const DRAFT_SNAPSHOT_KEY = 'homepage_draft_snapshot';

type PrismaScope = PrismaClient | Prisma.TransactionClient;

export type HomepagePreviewState = 'draft' | 'live';

export type HomepageHeroState = {
  title: string;
  subtitle: string;
  imageMode: 'category' | 'custom' | 'video';
  galleryCategory: string;
  imageUrls: string[];
  videoUrl: string;
  metaTitle: string;
  metaDescription: string;
  previewState: HomepagePreviewState;
};

export type HomepageSimilarExperienceOverride = {
  tourId: string;
  includeTourIds: string[];
  excludeTourIds: string[];
};

export type HomepageSimilarExperienceRules = {
  strategy: 'balanced' | 'similarity-first' | 'cross-sell';
  fallbackMode: 'top-rated' | 'most-booked' | 'manual';
  maxItems: number;
  minimumRating: number;
  priceTolerancePct: number;
  requireSameCity: boolean;
  requireSharedCategory: boolean;
  manualTourIds: string[];
  overrides: HomepageSimilarExperienceOverride[];
};

export type HomepageBlock = {
  id: string;
  type: string;
  label: string;
  isVisible: boolean;
  orderIndex: number;
  content: Record<string, unknown>;
  layout: Record<string, unknown>;
  state: 'draft' | 'published';
  updatedAt?: string | null;
  updatedBy?: string | null;
};

export type HomepageSnapshot = {
  hero: HomepageHeroState;
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
  similarExperienceRules: HomepageSimilarExperienceRules;
  blocks: HomepageBlock[];
};

type HomepageVersionRecord = {
  id: string;
  versionNumber: number;
  status: string;
  publishedAt: string;
  createdAt: string;
  createdById: string | null;
  createdByEmail: string | null;
  rolledBackFromVersion: string | null;
  changeSummary: Record<string, unknown> | null;
};

type HomepageVersionModel = {
  id: string;
  versionNumber: number;
  status: string;
  snapshot: unknown;
  changeSummary: unknown;
  createdById: string | null;
  createdByEmail: string | null;
  publishedAt: Date;
  rolledBackFromVersion: string | null;
  createdAt: Date;
};

function parseStoredStringArray(raw?: string | null) {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter(
          (value): value is string => typeof value === 'string' && value.trim().length > 0
        )
      : [];
  } catch {
    return [];
  }
}

function normalizeIdArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
    : [];
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function parseStoredJson(raw?: string | null) {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function clampNumber(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

function normalizeSimilarExperienceOverride(
  value: unknown,
  fallback?: HomepageSimilarExperienceOverride
): HomepageSimilarExperienceOverride {
  const source = asRecord(value);

  return {
    tourId:
      (typeof source.tourId === 'string' && source.tourId.trim().length > 0
        ? source.tourId.trim()
        : fallback?.tourId) ?? '',
    includeTourIds: normalizeIdArray(source.includeTourIds ?? fallback?.includeTourIds ?? []).slice(
      0,
      30
    ),
    excludeTourIds: normalizeIdArray(source.excludeTourIds ?? fallback?.excludeTourIds ?? []).slice(
      0,
      30
    ),
  };
}

function normalizeSimilarExperienceRules(
  value: unknown,
  fallback?: HomepageSimilarExperienceRules
): HomepageSimilarExperienceRules {
  const source = asRecord(value);
  const strategy =
    source.strategy === 'similarity-first' || source.strategy === 'cross-sell'
      ? source.strategy
      : (fallback?.strategy ?? 'balanced');
  const fallbackMode =
    source.fallbackMode === 'most-booked' || source.fallbackMode === 'manual'
      ? source.fallbackMode
      : (fallback?.fallbackMode ?? 'top-rated');
  const overridesSource = Array.isArray(source.overrides)
    ? source.overrides
    : (fallback?.overrides ?? []);

  return {
    strategy,
    fallbackMode,
    maxItems: clampNumber(source.maxItems, fallback?.maxItems ?? 6, 1, 12),
    minimumRating: clampNumber(source.minimumRating, fallback?.minimumRating ?? 4, 0, 5),
    priceTolerancePct: clampNumber(
      source.priceTolerancePct,
      fallback?.priceTolerancePct ?? 35,
      0,
      100
    ),
    requireSameCity:
      typeof source.requireSameCity === 'boolean'
        ? source.requireSameCity
        : (fallback?.requireSameCity ?? true),
    requireSharedCategory:
      typeof source.requireSharedCategory === 'boolean'
        ? source.requireSharedCategory
        : (fallback?.requireSharedCategory ?? true),
    manualTourIds: normalizeIdArray(source.manualTourIds ?? fallback?.manualTourIds ?? []).slice(
      0,
      30
    ),
    overrides: overridesSource
      .map((item) => normalizeSimilarExperienceOverride(item))
      .filter((item) => item.tourId.length > 0)
      .slice(0, 30),
  };
}

function normalizeHomepageBlock(value: unknown, fallback?: HomepageBlock): HomepageBlock {
  const source = asRecord(value);
  const id =
    (typeof source.id === 'string' && source.id.trim().length > 0
      ? source.id.trim()
      : fallback?.id) ?? `block-${Math.random().toString(36).slice(2, 10)}`;
  const type =
    (typeof source.type === 'string' && source.type.trim().length > 0
      ? source.type.trim()
      : fallback?.type) ?? 'editorial-content';
  const label =
    (typeof source.label === 'string' && source.label.trim().length > 0
      ? source.label.trim()
      : fallback?.label) ?? 'Homepage block';

  return {
    id,
    type,
    label,
    isVisible:
      typeof source.isVisible === 'boolean' ? source.isVisible : (fallback?.isVisible ?? true),
    orderIndex: clampNumber(source.orderIndex, fallback?.orderIndex ?? 0, 0, 500),
    content: asRecord(source.content ?? fallback?.content ?? {}),
    layout: asRecord(source.layout ?? fallback?.layout ?? {}),
    state: source.state === 'published' ? 'published' : (fallback?.state ?? 'draft'),
    updatedAt:
      typeof source.updatedAt === 'string'
        ? source.updatedAt
        : (fallback?.updatedAt ?? new Date().toISOString()),
    updatedBy:
      typeof source.updatedBy === 'string'
        ? source.updatedBy
        : (fallback?.updatedBy ?? 'SeaLand staff'),
  };
}

function buildDefaultHomepageBlocks(snapshot: {
  hero: HomepageHeroState;
  featuredTourIds: string[];
  featuredReviewIds: string[];
  destinationOrderIds: string[];
  visibleDestinationIds: string[];
}): HomepageBlock[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'block-hero',
      type: 'hero',
      label: 'Hero',
      isVisible: true,
      orderIndex: 0,
      content: {
        title: snapshot.hero.title,
        subtitle: snapshot.hero.subtitle,
      },
      layout: { style: 'full-bleed' },
      state: 'draft',
      updatedAt: now,
      updatedBy: 'SeaLand staff',
    },
    {
      id: 'block-featured-tours',
      type: 'featured-tours',
      label: 'Featured tours',
      isVisible: true,
      orderIndex: 1,
      content: { tourIds: snapshot.featuredTourIds },
      layout: { columns: 3 },
      state: 'draft',
      updatedAt: now,
      updatedBy: 'SeaLand staff',
    },
    {
      id: 'block-category-highlights',
      type: 'category-highlights',
      label: 'Category highlights',
      isVisible: true,
      orderIndex: 2,
      content: { title: 'Browse by category' },
      layout: { columns: 4 },
      state: 'draft',
      updatedAt: now,
      updatedBy: 'SeaLand staff',
    },
    {
      id: 'block-destination-highlights',
      type: 'destination-highlights',
      label: 'Destination highlights',
      isVisible: true,
      orderIndex: 3,
      content: { destinationIds: snapshot.visibleDestinationIds.slice(0, 8) },
      layout: { columns: 4 },
      state: 'draft',
      updatedAt: now,
      updatedBy: 'SeaLand staff',
    },
    {
      id: 'block-testimonial-rail',
      type: 'testimonial-review-rail',
      label: 'Testimonial / review rail',
      isVisible: snapshot.featuredReviewIds.length > 0,
      orderIndex: 4,
      content: { reviewIds: snapshot.featuredReviewIds },
      layout: { style: 'carousel' },
      state: 'draft',
      updatedAt: now,
      updatedBy: 'SeaLand staff',
    },
    {
      id: 'block-cta-strip',
      type: 'cta-strip',
      label: 'CTA strip',
      isVisible: true,
      orderIndex: 5,
      content: { title: 'Plan your Istanbul experience', ctaLabel: 'View all tours' },
      layout: { style: 'prominent' },
      state: 'draft',
      updatedAt: now,
      updatedBy: 'SeaLand staff',
    },
  ];
}

function normalizeHomepageBlocks(value: unknown, fallback: HomepageBlock[] = []) {
  const source = Array.isArray(value) ? value : fallback;
  return source
    .map((block, index) => normalizeHomepageBlock(block, fallback[index]))
    .sort((left, right) => left.orderIndex - right.orderIndex)
    .map((block, index) => ({ ...block, orderIndex: index }));
}

function normalizeHero(value: unknown, fallback?: HomepageHeroState): HomepageHeroState {
  const source = value && typeof value === 'object' ? (value as Partial<HomepageHeroState>) : {};

  return {
    title: source.title ?? fallback?.title ?? '',
    subtitle: source.subtitle ?? fallback?.subtitle ?? '',
    imageMode:
      source.imageMode === 'custom' || source.imageMode === 'video'
        ? source.imageMode
        : (fallback?.imageMode ?? 'category'),
    galleryCategory: source.galleryCategory ?? fallback?.galleryCategory ?? 'fotolar',
    imageUrls: normalizeIdArray(source.imageUrls ?? fallback?.imageUrls ?? []),
    videoUrl: source.videoUrl ?? fallback?.videoUrl ?? '',
    metaTitle: source.metaTitle ?? fallback?.metaTitle ?? '',
    metaDescription: source.metaDescription ?? fallback?.metaDescription ?? '',
    previewState: source.previewState === 'draft' ? 'draft' : (fallback?.previewState ?? 'live'),
  };
}

async function sanitizeHomepageSnapshotAssets(
  tx: PrismaScope,
  snapshot: HomepageSnapshot
): Promise<HomepageSnapshot> {
  const sanitizedHeroImageUrls = await filterActiveGalleryAssetUrls(tx, snapshot.hero.imageUrls);
  const sanitizedBlocks = await sanitizeHomepageBlocksGalleryAssets(tx, snapshot.blocks);

  if (
    sanitizedHeroImageUrls.length === snapshot.hero.imageUrls.length &&
    JSON.stringify(sanitizedBlocks) === JSON.stringify(snapshot.blocks)
  ) {
    return snapshot;
  }

  return {
    ...snapshot,
    hero: {
      ...snapshot.hero,
      imageUrls: sanitizedHeroImageUrls,
    },
    blocks: sanitizedBlocks as HomepageBlock[],
  };
}

export function normalizeHomepageSnapshot(
  value: unknown,
  fallback?: HomepageSnapshot
): HomepageSnapshot {
  const source = value && typeof value === 'object' ? (value as Partial<HomepageSnapshot>) : {};

  return {
    hero: normalizeHero(source.hero, fallback?.hero),
    featuredTourIds: normalizeIdArray(source.featuredTourIds ?? fallback?.featuredTourIds ?? []),
    featuredReviewIds: normalizeIdArray(
      source.featuredReviewIds ?? fallback?.featuredReviewIds ?? []
    ),
    destinationOrderIds: normalizeIdArray(
      source.destinationOrderIds ?? fallback?.destinationOrderIds ?? []
    ),
    visibleDestinationIds: normalizeIdArray(
      source.visibleDestinationIds ?? fallback?.visibleDestinationIds ?? []
    ),
    similarExperienceRules: normalizeSimilarExperienceRules(
      source.similarExperienceRules,
      fallback?.similarExperienceRules
    ),
    blocks: normalizeHomepageBlocks(source.blocks, fallback?.blocks ?? []),
  };
}

function buildHomepageHero(settingsMap: Record<string, string>): HomepageHeroState {
  const storedImageMode = settingsMap[HERO_IMAGE_MODE_KEY];

  return {
    title: settingsMap[HERO_TITLE_KEY] ?? '',
    subtitle: settingsMap[HERO_SUBTITLE_KEY] ?? '',
    imageMode:
      storedImageMode === 'custom' || storedImageMode === 'video' ? storedImageMode : 'category',
    videoUrl: settingsMap[HERO_VIDEO_URL_KEY] ?? '',
    galleryCategory: settingsMap[HERO_GALLERY_CATEGORY_KEY] ?? 'fotolar',
    imageUrls: parseStoredStringArray(settingsMap[HERO_IMAGE_URLS_KEY]),
    metaTitle: settingsMap[META_TITLE_KEY] ?? '',
    metaDescription: settingsMap[META_DESCRIPTION_KEY] ?? '',
    previewState: settingsMap[PREVIEW_STATE_KEY] === 'draft' ? 'draft' : 'live',
  };
}

async function readSettingsMap(tx: PrismaScope) {
  const settings = await tx.siteSetting.findMany({
    where: {
      key: {
        in: [
          HERO_TITLE_KEY,
          HERO_SUBTITLE_KEY,
          HERO_GALLERY_CATEGORY_KEY,
          HERO_IMAGE_MODE_KEY,
          HERO_IMAGE_URLS_KEY,
          HERO_VIDEO_URL_KEY,
          META_TITLE_KEY,
          META_DESCRIPTION_KEY,
          PREVIEW_STATE_KEY,
          HIDDEN_DESTINATIONS_KEY,
          FEATURED_TOURS_KEY,
          FEATURED_REVIEWS_KEY,
          SIMILAR_EXPERIENCE_RULES_KEY,
          HOMEPAGE_BLOCKS_KEY,
          DRAFT_SNAPSHOT_KEY,
        ],
      },
    },
  });

  return Object.fromEntries(settings.map((setting) => [setting.key, setting.value]));
}

async function readLiveHomepageSnapshot(tx: PrismaScope) {
  const [settingsMap, featuredTourRows, featuredReviewRows, destinations] = await Promise.all([
    readSettingsMap(tx),
    tx.tour.findMany({
      where: { isFeatured: true },
      orderBy: [{ updatedAt: 'desc' }, { title: 'asc' }],
      select: { id: true },
    }),
    tx.review.findMany({
      where: { isFeatured: true },
      orderBy: [{ createdAt: 'desc' }],
      select: { id: true },
    }),
    tx.destination.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: 'asc' },
      select: { id: true, isTop: true },
    }),
  ]);

  const featuredTourIds = [
    ...parseStoredStringArray(settingsMap[FEATURED_TOURS_KEY]),
    ...featuredTourRows
      .map((tour) => tour.id)
      .filter((id) => !parseStoredStringArray(settingsMap[FEATURED_TOURS_KEY]).includes(id)),
  ];
  const featuredReviewIds = [
    ...parseStoredStringArray(settingsMap[FEATURED_REVIEWS_KEY]),
    ...featuredReviewRows
      .map((review) => review.id)
      .filter((id) => !parseStoredStringArray(settingsMap[FEATURED_REVIEWS_KEY]).includes(id)),
  ];
  const destinationOrderIds = destinations.map((destination) => destination.id);
  const hiddenDestinationIds = parseStoredStringArray(settingsMap[HIDDEN_DESTINATIONS_KEY]);
  const topDestinationIds = new Set(
    destinations.filter((destination) => destination.isTop).map((destination) => destination.id)
  );
  const visibleDestinationIds = destinationOrderIds.filter(
    (id) => topDestinationIds.has(id) && !hiddenDestinationIds.includes(id)
  );
  const baseSnapshot = {
    hero: buildHomepageHero(settingsMap),
    featuredTourIds,
    featuredReviewIds,
    destinationOrderIds,
    visibleDestinationIds,
    similarExperienceRules: normalizeSimilarExperienceRules(
      parseStoredJson(settingsMap[SIMILAR_EXPERIENCE_RULES_KEY])
    ),
  };
  const storedBlocks = normalizeHomepageBlocks(parseStoredJson(settingsMap[HOMEPAGE_BLOCKS_KEY]));

  const snapshot = await sanitizeHomepageSnapshotAssets(tx, {
    ...baseSnapshot,
    blocks: storedBlocks.length ? storedBlocks : buildDefaultHomepageBlocks(baseSnapshot),
  });

  return {
    settingsMap,
    snapshot,
  };
}

async function hydrateHomepageState(tx: PrismaScope, snapshot: HomepageSnapshot) {
  const [featuredTours, featuredReviews, destinations] = await Promise.all([
    tx.tour.findMany({
      where: { id: { in: snapshot.featuredTourIds } },
      select: {
        id: true,
        title: true,
        slug: true,
        mainImage: true,
        price: true,
        rating: true,
        reviewCount: true,
        status: true,
        category: { select: { id: true, name: true } },
        location: { select: { id: true, name: true } },
      },
    }),
    tx.review.findMany({
      where: { id: { in: snapshot.featuredReviewIds } },
      include: {
        user: { select: { id: true, name: true } },
        tour: { select: { id: true, title: true, slug: true } },
        ratings: true,
      },
    }),
    tx.destination.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: 'asc' },
    }),
  ]);

  const featuredTourMap = new Map(featuredTours.map((tour) => [tour.id, tour]));
  const featuredReviewMap = new Map(featuredReviews.map((review) => [review.id, review]));
  const destinationMap = new Map(destinations.map((destination) => [destination.id, destination]));
  const orderedDestinationIds = [
    ...snapshot.destinationOrderIds.filter((id) => destinationMap.has(id)),
    ...destinations
      .map((destination) => destination.id)
      .filter((id) => !snapshot.destinationOrderIds.includes(id)),
  ];

  return {
    hero: snapshot.hero,
    featuredTours: snapshot.featuredTourIds
      .map((id) => featuredTourMap.get(id))
      .filter((tour): tour is NonNullable<typeof tour> => Boolean(tour)),
    featuredReviews: snapshot.featuredReviewIds
      .map((id) => featuredReviewMap.get(id))
      .filter((review): review is NonNullable<typeof review> => Boolean(review))
      .map((review) => ({
        ...review,
        sourceLabel: review.verified ? 'Verified booking' : 'Internal review',
      })),
    destinations: orderedDestinationIds
      .map((id) => destinationMap.get(id))
      .filter((destination): destination is NonNullable<typeof destination> => Boolean(destination))
      .map((destination) => ({
        ...destination,
        slug:
          normalizeDestinationSlug(
            getDestinationSlugSource({
              slug: destination.slug,
              langKey: destination.langKey,
              name: destination.name,
            })
          ) ?? destination.id,
        isVisible: snapshot.visibleDestinationIds.includes(destination.id),
      })),
    insights: {
      featuredTourCount: snapshot.featuredTourIds.length,
      featuredReviewCount: snapshot.featuredReviewIds.length,
      destinationCount: orderedDestinationIds.length,
      visibleDestinationCount: snapshot.visibleDestinationIds.length,
    },
  };
}

export function summarizeHomepageChange(before: HomepageSnapshot, after: HomepageSnapshot) {
  const changedSections = [
    before.hero.title !== after.hero.title ||
    before.hero.subtitle !== after.hero.subtitle ||
    before.hero.imageMode !== after.hero.imageMode ||
    before.hero.galleryCategory !== after.hero.galleryCategory ||
    before.hero.videoUrl !== after.hero.videoUrl ||
    JSON.stringify(before.hero.imageUrls) !== JSON.stringify(after.hero.imageUrls)
      ? 'hero'
      : null,
    JSON.stringify(before.featuredTourIds) !== JSON.stringify(after.featuredTourIds)
      ? 'featuredTours'
      : null,
    JSON.stringify(before.featuredReviewIds) !== JSON.stringify(after.featuredReviewIds)
      ? 'featuredReviews'
      : null,
    JSON.stringify(before.destinationOrderIds) !== JSON.stringify(after.destinationOrderIds) ||
    JSON.stringify(before.visibleDestinationIds) !== JSON.stringify(after.visibleDestinationIds)
      ? 'destinations'
      : null,
    JSON.stringify(before.similarExperienceRules) !== JSON.stringify(after.similarExperienceRules)
      ? 'similarExperienceRules'
      : null,
    JSON.stringify(before.blocks) !== JSON.stringify(after.blocks) ? 'blocks' : null,
    before.hero.metaTitle !== after.hero.metaTitle ||
    before.hero.metaDescription !== after.hero.metaDescription ||
    before.hero.previewState !== after.hero.previewState
      ? 'seo'
      : null,
  ].filter((value): value is string => Boolean(value));

  return {
    changedSections,
    heroTitleBefore: before.hero.title,
    heroTitleAfter: after.hero.title,
    featuredTourDelta: after.featuredTourIds.length - before.featuredTourIds.length,
    featuredReviewDelta: after.featuredReviewIds.length - before.featuredReviewIds.length,
    visibleDestinationDelta:
      after.visibleDestinationIds.length - before.visibleDestinationIds.length,
  };
}

async function upsertSiteSetting(tx: PrismaScope, key: string, value: string) {
  await tx.siteSetting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

export async function saveHomepageDraft(tx: PrismaScope, snapshot: HomepageSnapshot) {
  const sanitizedSnapshot = await sanitizeHomepageSnapshotAssets(tx, snapshot);
  await upsertSiteSetting(tx, DRAFT_SNAPSHOT_KEY, JSON.stringify(sanitizedSnapshot));
}

export async function applyHomepageSnapshot(tx: PrismaScope, snapshot: HomepageSnapshot) {
  const sanitizedSnapshot = await sanitizeHomepageSnapshotAssets(tx, snapshot);
  const hiddenDestinationIds = sanitizedSnapshot.destinationOrderIds.filter(
    (id) => !sanitizedSnapshot.visibleDestinationIds.includes(id)
  );

  await Promise.all([
    upsertSiteSetting(tx, HERO_TITLE_KEY, sanitizedSnapshot.hero.title),
    upsertSiteSetting(tx, HERO_SUBTITLE_KEY, sanitizedSnapshot.hero.subtitle),
    upsertSiteSetting(tx, HERO_GALLERY_CATEGORY_KEY, sanitizedSnapshot.hero.galleryCategory),
    upsertSiteSetting(tx, HERO_IMAGE_MODE_KEY, sanitizedSnapshot.hero.imageMode),
    upsertSiteSetting(tx, HERO_IMAGE_URLS_KEY, JSON.stringify(sanitizedSnapshot.hero.imageUrls)),
    upsertSiteSetting(tx, HERO_VIDEO_URL_KEY, sanitizedSnapshot.hero.videoUrl),
    upsertSiteSetting(tx, META_TITLE_KEY, sanitizedSnapshot.hero.metaTitle),
    upsertSiteSetting(tx, META_DESCRIPTION_KEY, sanitizedSnapshot.hero.metaDescription),
    upsertSiteSetting(tx, PREVIEW_STATE_KEY, sanitizedSnapshot.hero.previewState),
    upsertSiteSetting(tx, FEATURED_TOURS_KEY, JSON.stringify(sanitizedSnapshot.featuredTourIds)),
    upsertSiteSetting(
      tx,
      FEATURED_REVIEWS_KEY,
      JSON.stringify(sanitizedSnapshot.featuredReviewIds)
    ),
    upsertSiteSetting(
      tx,
      SIMILAR_EXPERIENCE_RULES_KEY,
      JSON.stringify(sanitizedSnapshot.similarExperienceRules)
    ),
    upsertSiteSetting(tx, HOMEPAGE_BLOCKS_KEY, JSON.stringify(sanitizedSnapshot.blocks)),
    upsertSiteSetting(tx, HIDDEN_DESTINATIONS_KEY, JSON.stringify(hiddenDestinationIds)),
    saveHomepageDraft(tx, sanitizedSnapshot),
  ]);

  await tx.tour.updateMany({
    where: { isFeatured: true, id: { notIn: sanitizedSnapshot.featuredTourIds } },
    data: { isFeatured: false },
  });

  if (sanitizedSnapshot.featuredTourIds.length > 0) {
    await tx.tour.updateMany({
      where: { id: { in: sanitizedSnapshot.featuredTourIds } },
      data: { isFeatured: true },
    });
  }

  await tx.review.updateMany({
    where: { isFeatured: true, id: { notIn: sanitizedSnapshot.featuredReviewIds } },
    data: { isFeatured: false },
  });

  if (sanitizedSnapshot.featuredReviewIds.length > 0) {
    await tx.review.updateMany({
      where: { id: { in: sanitizedSnapshot.featuredReviewIds } },
      data: { isFeatured: true },
    });
  }

  await tx.destination.updateMany({
    where: {
      isTop: true,
      id: { notIn: sanitizedSnapshot.visibleDestinationIds },
    },
    data: { isTop: false },
  });

  if (sanitizedSnapshot.visibleDestinationIds.length > 0) {
    await tx.destination.updateMany({
      where: {
        id: { in: sanitizedSnapshot.visibleDestinationIds },
        isActive: true,
      },
      data: { isTop: true },
    });
  }

  await Promise.all(
    sanitizedSnapshot.destinationOrderIds.map((id, index) =>
      tx.destination.updateMany({
        where: { id },
        data: { orderIndex: index },
      })
    )
  );
}

async function getNextHomepageVersionNumber(tx: PrismaScope) {
  const latest = await tx.homepageVersion.findFirst({
    orderBy: { versionNumber: 'desc' },
    select: { versionNumber: true },
  });

  return (latest?.versionNumber ?? 0) + 1;
}

export async function createHomepageVersion(params: {
  tx: PrismaScope;
  snapshot: HomepageSnapshot;
  status: 'published' | 'rollback';
  before: HomepageSnapshot;
  createdById?: string | null;
  createdByEmail?: string | null;
  rolledBackFromVersion?: string | null;
}) {
  const versionNumber = await getNextHomepageVersionNumber(params.tx);

  const version = await params.tx.homepageVersion.create({
    data: {
      versionNumber,
      status: params.status,
      snapshot: params.snapshot as unknown as Prisma.InputJsonValue,
      changeSummary: summarizeHomepageChange(
        params.before,
        params.snapshot
      ) as Prisma.InputJsonValue,
      createdById: params.createdById ?? null,
      createdByEmail: params.createdByEmail ?? null,
      rolledBackFromVersion: params.rolledBackFromVersion ?? null,
    },
  });

  return serializeHomepageVersion(version);
}

export function serializeHomepageVersion(version: HomepageVersionModel): HomepageVersionRecord {
  return {
    id: version.id,
    versionNumber: version.versionNumber,
    status: version.status,
    publishedAt: version.publishedAt.toISOString(),
    createdAt: version.createdAt.toISOString(),
    createdById: version.createdById ?? null,
    createdByEmail: version.createdByEmail ?? null,
    rolledBackFromVersion: version.rolledBackFromVersion ?? null,
    changeSummary:
      version.changeSummary && typeof version.changeSummary === 'object'
        ? (version.changeSummary as Record<string, unknown>)
        : null,
  };
}

export async function getHomepageAdminState(tx: PrismaScope = prisma) {
  const [{ snapshot: liveSnapshot, settingsMap }, versions] = await Promise.all([
    readLiveHomepageSnapshot(tx),
    tx.homepageVersion.findMany({
      orderBy: [{ publishedAt: 'desc' }, { versionNumber: 'desc' }],
      take: 8,
    }),
  ]);

  const draftSnapshot = await sanitizeHomepageSnapshotAssets(
    tx,
    normalizeHomepageSnapshot(parseStoredJson(settingsMap[DRAFT_SNAPSHOT_KEY]), liveSnapshot)
  );

  const [live, draft] = await Promise.all([
    hydrateHomepageState(tx, liveSnapshot),
    hydrateHomepageState(tx, draftSnapshot),
  ]);

  return {
    ...live,
    live,
    draft,
    liveSnapshot,
    draftSnapshot,
    versions: versions.map((version) => serializeHomepageVersion(version)),
    previewUrls: {
      live: '/api/admin/homepage/preview?state=live',
      draft: '/api/admin/homepage/preview?state=draft',
    },
  };
}

export async function getHomepagePreviewState(
  state: HomepagePreviewState,
  tx: PrismaScope = prisma
) {
  const homepage = await getHomepageAdminState(tx);
  return state === 'draft' ? homepage.draft : homepage.live;
}

export async function getHomepageVersionSnapshot(versionId: string, tx: PrismaScope = prisma) {
  const version = await tx.homepageVersion.findUnique({
    where: { id: versionId },
  });

  if (!version) {
    return null;
  }

  return normalizeHomepageSnapshot(version.snapshot);
}
