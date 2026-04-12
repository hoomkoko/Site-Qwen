import { tourStudioStepDefinitions } from '@sealand/catalog-types';
import type { AdminGatewayCatalogVersionRecord } from '@sealand/admin-sdk';

import { fetchAdminGateway } from './admin-gateway';
import {
  type ReadinessState,
  type SuperAdminTourRecord,
  listSuperAdminTours,
} from './super-admin-data';

interface PublicTourDetailRecord {
  id: string;
  title: string;
  slug?: string | null;
  description?: string | null;
  subtitle?: string | null;
  status?: string | null;
  price?: number | null;
  adultPrice?: number | null;
  childPrice?: number | null;
  currency?: string | null;
  durationText?: string | null;
  pricingType?: string | null;
  isFeatured?: boolean | null;
  badge?: string | null;
  customTag?: string | null;
  mainImage?: string | null;
  gallery?: string[] | null;
  highlights?: string[] | null;
  includes?: string[] | null;
  excludes?: string[] | null;
  importantInfo?: string[] | null;
  itinerary?: unknown;
  meetingInfo?: unknown;
  guideInfo?: unknown;
  bookingQuestions?: unknown;
  addons?: unknown;
  category?: { name?: string | null } | null;
  location?: { name?: string | null } | null;
  updatedAt?: string | null;
  versions?: AdminGatewayCatalogVersionRecord[] | null;
}

interface AdminGatewayTourOptionRecord {
  id: string;
  tourId: string;
  title: string;
  description?: string | null;
  price?: number | null;
  childPrice?: number | null;
  originalPrice?: number | null;
  pricingType?: string | null;
  isPopular?: boolean | null;
  isDefault?: boolean | null;
  greetingLang?: string | null;
  meetingPoint?: string | null;
  cancellationHrs?: number | null;
  reserveNowPay?: boolean | null;
  sortOrder?: number | null;
  status?: string | null;
  languages?: string[] | null;
  timeSlots?: string[] | null;
  summaryBullets?: string[] | null;
  availabilityNote?: string | null;
}

export interface StudioStep {
  id: string;
  label: string;
  summary: string;
  state: ReadinessState;
}

export interface TourStudioOptionCard {
  id: string;
  title: string;
  description: string | null;
  status: string;
  price: number;
  childPrice: number | null;
  priceLabel: string;
  readinessScore: number;
  state: ReadinessState;
  isDefault: boolean;
  isPopular: boolean;
  reserveNowPay: boolean;
  scheduleSummary: string;
  languageSummary: string;
  meetingSummary: string;
  cancellationSummary: string;
  merchandisingBadges: string[];
  languages: string[];
  timeSlots: string[];
  summaryBullets: string[];
  meetingPoint: string | null;
  cancellationHrs: number | null;
  nextAction: string;
}

export interface SuperAdminTourStudio {
  tour: SuperAdminTourRecord;
  slug: string | null;
  subtitle: string | null;
  status: string;
  price: number;
  adultPrice: number | null;
  childPrice: number | null;
  durationText: string | null;
  pricingType: string | null;
  isFeatured: boolean;
  description: string | null;
  heroImage: string | null;
  gallery: string[];
  includes: string[];
  excludes: string[];
  importantInfo: string[];
  guideLanguages: string[];
  itineraryStops: string[];
  meetingMode: string;
  meetingPointsCount: number;
  pickupSummary: string | null;
  bookingQuestionsCount: number;
  addonsCount: number;
  badges: string[];
  blockers: string[];
  warnings: string[];
  steps: StudioStep[];
  options: TourStudioOptionCard[];
  previewSurfaces: string[];
  releaseFacts: { label: string; value: string }[];
  versions: AdminGatewayCatalogVersionRecord[];
}

export interface OptionsStudioWorkspace {
  tours: SuperAdminTourRecord[];
  selectedTour: SuperAdminTourRecord;
  options: TourStudioOptionCard[];
  selectedOption: TourStudioOptionCard;
  summary: {
    total: number;
    defaultCount: number;
    popularCount: number;
    readyCount: number;
    averageReadiness: number;
  };
}

export interface ReleaseConsoleData {
  ready: SuperAdminTourRecord[];
  review: SuperAdminTourRecord[];
  blocked: SuperAdminTourRecord[];
}

export function createEmptyOptionCard(
  partial?: Partial<TourStudioOptionCard>
): TourStudioOptionCard {
  return {
    id: partial?.id ?? '',
    title: partial?.title ?? '',
    description: partial?.description ?? null,
    status: partial?.status ?? 'draft',
    price: partial?.price ?? 0,
    childPrice: partial?.childPrice ?? null,
    priceLabel: partial?.priceLabel ?? 'Pricing needs review',
    readinessScore: partial?.readinessScore ?? 18,
    state: partial?.state ?? 'blocked',
    isDefault: partial?.isDefault ?? false,
    isPopular: partial?.isPopular ?? false,
    reserveNowPay: partial?.reserveNowPay ?? true,
    scheduleSummary: partial?.scheduleSummary ?? 'Schedule needed',
    languageSummary: partial?.languageSummary ?? 'Language setup needed',
    meetingSummary: partial?.meetingSummary ?? 'Meeting override needed',
    cancellationSummary: partial?.cancellationSummary ?? 'Cancellation summary needed',
    merchandisingBadges: partial?.merchandisingBadges ?? [],
    languages: partial?.languages ?? [],
    timeSlots: partial?.timeSlots ?? [],
    summaryBullets: partial?.summaryBullets ?? [],
    meetingPoint: partial?.meetingPoint ?? null,
    cancellationHrs: partial?.cancellationHrs ?? null,
    nextAction:
      partial?.nextAction ?? 'Complete identity, pricing, and schedule details before release.',
  };
}

function formatCurrency(amount: number, currency = 'TRY') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatPriceLabel(
  amount?: number | null,
  childPrice?: number | null,
  originalPrice?: number | null,
  currency?: string | null
) {
  if (!amount || amount <= 0) {
    return 'Pricing needs review';
  }

  const base = formatCurrency(amount, currency ?? 'TRY');
  const extras = [
    childPrice && childPrice > 0 ? `child ${formatCurrency(childPrice, currency ?? 'TRY')}` : null,
    originalPrice && originalPrice > amount
      ? `was ${formatCurrency(originalPrice, currency ?? 'TRY')}`
      : null,
  ].filter(Boolean);

  return extras.length ? `${base} · ${extras.join(' · ')}` : base;
}

function asString(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => asString(item)).filter((item): item is string => Boolean(item))
    : [];
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function humanizeLabel(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

function extractMeetingMode(meetingInfo: unknown) {
  const record = asRecord(meetingInfo);
  return humanizeLabel(asString(record?.meetingType) ?? 'Not configured');
}

function extractMeetingPointsCount(meetingInfo: unknown) {
  const record = asRecord(meetingInfo);
  const points = record?.meetingPoints;
  return Array.isArray(points) ? points.length : 0;
}

function extractPickupSummary(meetingInfo: unknown) {
  const record = asRecord(meetingInfo);
  return asString(record?.pickupDetails);
}

function extractGuideLanguages(guideInfo: unknown) {
  const record = asRecord(guideInfo);
  const supported = Array.isArray(record?.supportedLangs) ? record?.supportedLangs : [];

  return supported
    .map((item) => asString(asRecord(item)?.language))
    .filter((item): item is string => Boolean(item));
}

function extractItineraryStops(itinerary: unknown) {
  if (!Array.isArray(itinerary)) {
    return [];
  }

  return itinerary
    .map((item, index) => {
      const record = asRecord(item);
      return (
        asString(record?.title) ??
        asString(record?.label) ??
        asString(record?.description) ??
        `Stop ${index + 1}`
      );
    })
    .slice(0, 8);
}

function countJsonItems(value: unknown) {
  return Array.isArray(value) ? value.length : 0;
}

function getOptionReadiness(option: AdminGatewayTourOptionRecord) {
  const checks = [
    { label: 'Identity', pass: Boolean(asString(option.title)) },
    { label: 'Price', pass: typeof option.price === 'number' && option.price > 0 },
    { label: 'Summary', pass: asStringList(option.summaryBullets).length > 0 },
    {
      label: 'Schedule',
      pass: asStringList(option.timeSlots).length > 0 || Boolean(asString(option.availabilityNote)),
    },
    {
      label: 'Language',
      pass: asStringList(option.languages).length > 0 || Boolean(asString(option.greetingLang)),
    },
    {
      label: 'Meeting',
      pass: Boolean(asString(option.meetingPoint)),
    },
  ];

  const passed = checks.filter((check) => check.pass).length;
  const firstFailure = checks.find((check) => !check.pass)?.label ?? null;
  const score = Math.round((passed / checks.length) * 100);

  return {
    score,
    state: (score >= 84 ? 'ready' : score >= 55 ? 'watch' : 'blocked') as ReadinessState,
    nextAction: firstFailure
      ? `Finish ${firstFailure.toLowerCase()} setup before the option goes to release review.`
      : 'Option is ready for preview and controlled release.',
  };
}

function mapOptionCard(
  option: AdminGatewayTourOptionRecord,
  currency: string | null | undefined
): TourStudioOptionCard {
  const readiness = getOptionReadiness(option);
  const languages = asStringList(option.languages);
  const slots = asStringList(option.timeSlots);
  const bullets = asStringList(option.summaryBullets);
  const merchandisingBadges = [
    option.isDefault ? 'Default' : null,
    option.isPopular ? 'Popular' : null,
    option.reserveNowPay ? 'Reserve now pay later' : null,
  ].filter((item): item is string => Boolean(item));

  return {
    id: option.id,
    title: option.title,
    description: asString(option.description),
    status: option.status ?? 'active',
    price: option.price ?? 0,
    childPrice: option.childPrice ?? null,
    priceLabel: formatPriceLabel(option.price, option.childPrice, option.originalPrice, currency),
    readinessScore: readiness.score,
    state: readiness.state,
    isDefault: Boolean(option.isDefault),
    isPopular: Boolean(option.isPopular),
    reserveNowPay: Boolean(option.reserveNowPay),
    scheduleSummary: slots.length ? `${slots.length} time slots configured` : 'Schedule needed',
    languageSummary: languages.length
      ? languages.join(', ')
      : (asString(option.greetingLang) ?? 'Language setup needed'),
    meetingSummary: asString(option.meetingPoint) ?? 'Meeting override needed',
    cancellationSummary: option.cancellationHrs
      ? `Free cancellation until ${option.cancellationHrs}h before start`
      : 'Cancellation summary needed',
    merchandisingBadges,
    languages,
    timeSlots: slots,
    summaryBullets: bullets.slice(0, 3),
    meetingPoint: asString(option.meetingPoint),
    cancellationHrs: option.cancellationHrs ?? null,
    nextAction: readiness.nextAction,
  };
}

function getTourBlockers(
  tour: SuperAdminTourRecord,
  detail: PublicTourDetailRecord,
  options: readonly TourStudioOptionCard[]
) {
  const blockers = new Set<string>();

  if (!asString(detail.slug)) blockers.add('Slug is missing.');
  if (!asString(detail.mainImage)) blockers.add('Hero media is missing.');
  if (asStringList(detail.highlights).length < 3) blockers.add('Highlights need to be completed.');
  if (!extractItineraryStops(detail.itinerary).length) blockers.add('Itinerary is not configured.');
  if (!extractMeetingPointsCount(detail.meetingInfo)) blockers.add('Meeting points are missing.');
  if (!options.length) blockers.add('At least one sellable option is required.');
  if (!options.some((option) => option.merchandisingBadges.includes('Default'))) {
    blockers.add('A default option must be assigned.');
  }

  if (tour.lifecycle === 'qa-blocked') {
    blockers.add('Catalog QA has already blocked this record.');
  }

  return [...blockers];
}

function getTourWarnings(detail: PublicTourDetailRecord, options: readonly TourStudioOptionCard[]) {
  const warnings = new Set<string>();

  if (!asString(detail.subtitle)) warnings.add('Subtitle is still empty.');
  if ((detail.description?.trim().length ?? 0) < 180) warnings.add('Description needs more depth.');
  if (asStringList(detail.includes).length < 2) warnings.add('Inclusions should be tightened.');
  if (!countJsonItems(detail.bookingQuestions))
    warnings.add('Booking questions are not configured.');
  if (!countJsonItems(detail.addons)) warnings.add('Add-ons are not mapped yet.');
  if (options.some((option) => option.state !== 'ready')) {
    warnings.add('One or more options still need validation before publish.');
  }

  return [...warnings];
}

function buildStudioSteps(input: {
  detail: PublicTourDetailRecord;
  options: readonly TourStudioOptionCard[];
  blockers: readonly string[];
  warnings: readonly string[];
}) {
  const highlights = asStringList(input.detail.highlights);
  const includes = asStringList(input.detail.includes);
  const excludes = asStringList(input.detail.excludes);
  const itinerary = extractItineraryStops(input.detail.itinerary);
  const meetingPoints = extractMeetingPointsCount(input.detail.meetingInfo);
  const gallery = asStringList(input.detail.gallery);
  const guideLanguages = extractGuideLanguages(input.detail.guideInfo);
  const importantInfo = asStringList(input.detail.importantInfo);
  const hasDefaultOption = input.options.some((option) =>
    option.merchandisingBadges.includes('Default')
  );

  const steps: StudioStep[] = [
    {
      id: 'basics',
      label: tourStudioStepDefinitions[0],
      summary: asString(input.detail.slug)
        ? 'Identity and slug are established.'
        : 'Slug still needed.',
      state: asString(input.detail.slug) ? 'ready' : 'blocked',
    },
    {
      id: 'taxonomy',
      label: tourStudioStepDefinitions[1],
      summary:
        asString(input.detail.category?.name) && asString(input.detail.location?.name)
          ? 'Category and location are mapped.'
          : 'Category or location still needs attention.',
      state:
        asString(input.detail.category?.name) && asString(input.detail.location?.name)
          ? 'ready'
          : 'watch',
    },
    {
      id: 'media',
      label: tourStudioStepDefinitions[2],
      summary: asString(input.detail.mainImage)
        ? `${gallery.length || 1} gallery assets are wired.`
        : 'Hero media is still missing.',
      state: asString(input.detail.mainImage)
        ? gallery.length >= 5
          ? 'ready'
          : 'watch'
        : 'blocked',
    },
    {
      id: 'summary',
      label: tourStudioStepDefinitions[3],
      summary: highlights.length
        ? `${highlights.length} highlights are ready for the PDP.`
        : 'Marketing summary is still thin.',
      state: highlights.length >= 3 ? 'ready' : highlights.length > 0 ? 'watch' : 'blocked',
    },
    {
      id: 'booking',
      label: tourStudioStepDefinitions[4],
      summary: asString(input.detail.pricingType)
        ? `${humanizeLabel(input.detail.pricingType ?? 'Unknown')} pricing is configured.`
        : 'Pricing mode needs review.',
      state: asString(input.detail.pricingType) ? 'ready' : 'blocked',
    },
    {
      id: 'options',
      label: tourStudioStepDefinitions[5],
      summary: input.options.length
        ? `${input.options.length} sellable options in the package.`
        : 'Options have not been created yet.',
      state:
        input.options.length && hasDefaultOption
          ? 'ready'
          : input.options.length
            ? 'watch'
            : 'blocked',
    },
    {
      id: 'itinerary',
      label: tourStudioStepDefinitions[6],
      summary: itinerary.length
        ? `${itinerary.length} itinerary stops mapped.`
        : 'Tour flow is not set up.',
      state: itinerary.length ? 'ready' : 'blocked',
    },
    {
      id: 'meeting',
      label: tourStudioStepDefinitions[7],
      summary: meetingPoints
        ? `${meetingPoints} meeting points configured.`
        : 'Meeting logistics still need a publish-safe setup.',
      state: meetingPoints ? 'ready' : 'blocked',
    },
    {
      id: 'inclusions',
      label: tourStudioStepDefinitions[8],
      summary:
        includes.length || excludes.length
          ? `${includes.length} inclusions and ${excludes.length} exclusions tracked.`
          : 'Public scope needs inclusion and exclusion content.',
      state:
        includes.length >= 2 ? 'ready' : includes.length || excludes.length ? 'watch' : 'blocked',
    },
    {
      id: 'important',
      label: tourStudioStepDefinitions[9],
      summary: importantInfo.length
        ? `${importantInfo.length} important-info entries are captured.`
        : 'Important information is still missing.',
      state: importantInfo.length ? 'ready' : 'watch',
    },
    {
      id: 'policies',
      label: tourStudioStepDefinitions[10],
      summary:
        includes.length && importantInfo.length
          ? 'Policy and FAQ foundations are partially covered.'
          : 'Policies and FAQs still need structured editorial review.',
      state: includes.length && importantInfo.length ? 'watch' : 'blocked',
    },
    {
      id: 'seo',
      label: tourStudioStepDefinitions[11],
      summary: asString(input.detail.slug)
        ? 'Slug exists and metadata can now be refined.'
        : 'SEO setup is blocked until slug and summary are stable.',
      state: asString(input.detail.slug) ? 'watch' : 'blocked',
    },
    {
      id: 'channel',
      label: tourStudioStepDefinitions[12],
      summary: guideLanguages.length
        ? `Guide support in ${guideLanguages.join(', ')} can feed channel mapping.`
        : 'Channel mapping needs language and supplier metadata.',
      state: guideLanguages.length ? 'watch' : 'blocked',
    },
    {
      id: 'preview',
      label: tourStudioStepDefinitions[13],
      summary: input.blockers.length
        ? `${input.blockers.length} blocker(s) still prevent release.`
        : input.warnings.length
          ? `${input.warnings.length} warning(s) need a final pass.`
          : 'Preview package is clean.',
      state: input.blockers.length ? 'blocked' : input.warnings.length ? 'watch' : 'ready',
    },
    {
      id: 'release',
      label: tourStudioStepDefinitions[14],
      summary: input.blockers.length
        ? 'Do not publish until blockers are cleared.'
        : 'Ready for release review and approval notes.',
      state: input.blockers.length ? 'blocked' : 'ready',
    },
  ];

  return steps;
}

export function createEmptyTourStudio() {
  return {
    tour: {
      id: '',
      title: 'New draft tour',
      city: 'Location pending',
      category: 'Category pending',
      updatedLabel: 'Not saved yet',
      optionsCount: 0,
      lifecycle: 'draft' as const,
      readinessScore: 12,
      priceBand: 'Pricing needs review',
      statusLabel: 'Draft',
      publishStatus: 'Draft',
      channelMappingStatus: 'Not mapped',
      ownerLabel: 'Unassigned',
      bookingsCount: 0,
      wishlistCount: 0,
      nextAction: 'Add identity, media, and at least one sellable option to begin validation.',
      highlights: ['Add a public title', 'Choose a hero image', 'Define the first option'],
      readiness: [
        { label: 'Copy', state: 'blocked' as const },
        { label: 'Pricing', state: 'blocked' as const },
        { label: 'Media', state: 'blocked' as const },
        { label: 'QA', state: 'watch' as const },
      ],
      missingIndicators: [
        'Missing hero media',
        'Missing itinerary',
        'Missing highlights',
        'No default option',
      ],
      hasScheduledRelease: false,
      hasUnpublishedChanges: true,
    },
    slug: null,
    subtitle: null,
    status: 'draft',
    price: 0,
    adultPrice: null,
    childPrice: null,
    durationText: null,
    pricingType: 'PER_PERSON',
    isFeatured: false,
    description: null,
    heroImage: null,
    gallery: [],
    includes: [],
    excludes: [],
    importantInfo: [],
    guideLanguages: [],
    itineraryStops: [],
    meetingMode: 'Not configured',
    meetingPointsCount: 0,
    pickupSummary: null,
    bookingQuestionsCount: 0,
    addonsCount: 0,
    badges: [],
    blockers: [
      'Public title and slug are still missing.',
      'Hero media is missing.',
      'At least one sellable option is required.',
    ],
    warnings: ['Policies, SEO, and channel mapping will need follow-up after the first save.'],
    steps: tourStudioStepDefinitions.map((label, index) => ({
      id: `step-${index + 1}`,
      label,
      summary:
        index === 0
          ? 'Start with the basics and save the first draft.'
          : 'This section will activate once the draft has core tour data.',
      state: index === 0 ? 'watch' : 'blocked',
    })),
    options: [],
    previewSurfaces: [
      'Discovery card',
      'PDP desktop',
      'PDP mobile',
      'Cart line item',
      'Checkout summary',
      'Homepage featured module',
    ],
    releaseFacts: [
      { label: 'Lifecycle', value: 'Draft' },
      { label: 'Readiness score', value: '12%' },
      { label: 'Catalog status', value: 'Draft' },
      { label: 'Updated', value: 'Not saved yet' },
      { label: 'Options', value: '0' },
      { label: 'Demand pulse', value: '0 bookings' },
    ],
    versions: [],
  } satisfies SuperAdminTourStudio;
}

export async function getSuperAdminTourStudio(
  tourId: string
): Promise<SuperAdminTourStudio | null> {
  const tours = await listSuperAdminTours();
  const selectedTour = tours.find((tour) => tour.id === tourId);

  if (!selectedTour) {
    return null;
  }

  const [detail, rawOptions] = await Promise.all([
    fetchAdminGateway<PublicTourDetailRecord>(`/api/admin/tours/${tourId}`),
    fetchAdminGateway<AdminGatewayTourOptionRecord[]>(`/api/admin/tours/${tourId}/options`),
  ]);

  const options = rawOptions.map((option) => mapOptionCard(option, detail.currency));
  const blockers = getTourBlockers(selectedTour, detail, options);
  const warnings = getTourWarnings(detail, options);
  const steps = buildStudioSteps({ detail, options, blockers, warnings });
  const badges = [detail.badge, detail.customTag]
    .map((item) => asString(item))
    .filter((item): item is string => Boolean(item));

  const versions = detail.versions ?? [];
  const latestVersion = versions[0] ?? null;

  return {
    tour: selectedTour,
    slug: asString(detail.slug),
    subtitle: asString(detail.subtitle),
    status: detail.status ?? 'draft',
    price: detail.price ?? 0,
    adultPrice: detail.adultPrice ?? null,
    childPrice: detail.childPrice ?? null,
    durationText: asString(detail.durationText),
    pricingType: asString(detail.pricingType),
    isFeatured: Boolean(detail.isFeatured),
    description: asString(detail.description),
    heroImage: asString(detail.mainImage),
    gallery: asStringList(detail.gallery),
    includes: asStringList(detail.includes),
    excludes: asStringList(detail.excludes),
    importantInfo: asStringList(detail.importantInfo),
    guideLanguages: extractGuideLanguages(detail.guideInfo),
    itineraryStops: extractItineraryStops(detail.itinerary),
    meetingMode: extractMeetingMode(detail.meetingInfo),
    meetingPointsCount: extractMeetingPointsCount(detail.meetingInfo),
    pickupSummary: extractPickupSummary(detail.meetingInfo),
    bookingQuestionsCount: countJsonItems(detail.bookingQuestions),
    addonsCount: countJsonItems(detail.addons),
    badges,
    blockers,
    warnings,
    steps,
    options,
    previewSurfaces: [
      'Discovery card',
      'PDP desktop',
      'PDP mobile',
      'Cart line item',
      'Checkout summary',
      'Homepage featured module',
    ],
    releaseFacts: [
      { label: 'Lifecycle', value: humanizeLabel(selectedTour.lifecycle) },
      { label: 'Readiness score', value: `${selectedTour.readinessScore}%` },
      { label: 'Catalog status', value: selectedTour.statusLabel },
      { label: 'Updated', value: selectedTour.updatedLabel },
      { label: 'Options', value: `${selectedTour.optionsCount}` },
      { label: 'Demand pulse', value: `${selectedTour.bookingsCount} bookings` },
      {
        label: 'Latest version',
        value: latestVersion ? `v${latestVersion.versionNumber}` : 'None yet',
      },
      {
        label: 'Release state',
        value: latestVersion
          ? humanizeLabel(latestVersion.status)
          : humanizeLabel(selectedTour.lifecycle),
      },
    ],
    versions,
  };
}

export async function getOptionsStudioWorkspace(params?: {
  tourId?: string;
  optionId?: string;
  query?: string;
}): Promise<OptionsStudioWorkspace | null> {
  const tours = await listSuperAdminTours();
  const normalizedQuery = params?.query?.trim().toLowerCase() ?? '';

  const visibleTours = normalizedQuery
    ? tours.filter((tour) =>
        [tour.title, tour.city, tour.category].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        )
      )
    : tours;

  const selectedTour = visibleTours.find((tour) => tour.id === params?.tourId) ?? visibleTours[0];

  if (!selectedTour) {
    return null;
  }

  const detail = await fetchAdminGateway<PublicTourDetailRecord>(
    `/api/admin/tours/${selectedTour.id}`
  );
  const rawOptions = await fetchAdminGateway<AdminGatewayTourOptionRecord[]>(
    `/api/admin/tours/${selectedTour.id}/options`
  );
  const options = rawOptions.map((option) => mapOptionCard(option, detail.currency));
  const selectedOption = options.find((option) => option.id === params?.optionId) ?? options[0];

  if (!selectedOption) {
    return null;
  }

  const defaultCount = options.filter((option) =>
    option.merchandisingBadges.includes('Default')
  ).length;
  const popularCount = options.filter((option) =>
    option.merchandisingBadges.includes('Popular')
  ).length;
  const readyCount = options.filter((option) => option.state === 'ready').length;
  const averageReadiness = Math.round(
    options.reduce((sum, option) => sum + option.readinessScore, 0) / options.length
  );

  return {
    tours: visibleTours,
    selectedTour,
    options,
    selectedOption,
    summary: {
      total: options.length,
      defaultCount,
      popularCount,
      readyCount,
      averageReadiness,
    },
  };
}

export async function getOptionStudioDetail(optionId: string) {
  const tours = await listSuperAdminTours();

  for (const tour of tours) {
    const detail = await fetchAdminGateway<PublicTourDetailRecord>(`/api/admin/tours/${tour.id}`);
    const rawOptions = await fetchAdminGateway<AdminGatewayTourOptionRecord[]>(
      `/api/admin/tours/${tour.id}/options`
    );
    const options = rawOptions.map((option) => mapOptionCard(option, detail.currency));
    const selectedOption = options.find((option) => option.id === optionId);

    if (selectedOption) {
      return {
        selectedTour: tour,
        options,
        selectedOption,
      };
    }
  }

  return null;
}

export async function getReleaseConsoleData(): Promise<ReleaseConsoleData> {
  const tours = await listSuperAdminTours();

  return {
    ready: tours
      .filter((tour) => tour.lifecycle === 'published' || tour.lifecycle === 'validated')
      .sort((left, right) => right.readinessScore - left.readinessScore)
      .slice(0, 6),
    review: tours
      .filter((tour) => tour.lifecycle === 'draft')
      .sort((left, right) => right.readinessScore - left.readinessScore)
      .slice(0, 6),
    blocked: tours
      .filter((tour) => tour.lifecycle === 'qa-blocked')
      .sort((left, right) => right.readinessScore - left.readinessScore)
      .slice(0, 6),
  };
}
