// ─── OTA-Ready Export Mapping ────────────────────────────────────────────────
// Maps SeaLand tour data into channel-neutral and OTA-specific export payloads.
// Used for Viator, GetYourGuide, Klook, and generic channel integrations.

import type { SuperAdminTourStudio, TourStudioOptionCard } from './super-admin-studio-data';

// ── Channel-neutral export types ────────────────────────────────────────────

export interface OTAProductExport {
  /** SeaLand internal tour ID */
  productId: string;
  /** Public product title */
  title: string;
  /** URL-safe slug */
  slug: string | null;
  /** Product lifecycle state */
  status: string;
  /** Short marketing description */
  shortDescription: string | null;
  /** Full HTML/text description */
  fullDescription: string | null;
  /** Category information */
  category: {
    id: string | null;
    destinationId: string | null;
    locationId: string | null;
  };
  /** Duration */
  duration: {
    label: string | null;
    hours: number | null;
  };
  /** Media */
  media: {
    heroImage: string | null;
    gallery: string[];
    videoUrl: string | null;
  };
  /** Highlights / key features */
  highlights: string[];
  /** What's included */
  inclusions: string[];
  /** What's excluded */
  exclusions: string[];
  /** Important guest info */
  importantInfo: string[];
  /** Meeting / pickup logistics */
  logistics: {
    meetingType: string | null;
    pickupDetails: string | null;
    meetingPointCount: number;
  };
  /** Trust / about-activity signals */
  trustSignals: {
    cancellation: string | null;
    ticketType: string | null;
    confirmation: string | null;
    pickup: string | null;
    accessibility: string | null;
    reserveNowPayLater: boolean;
  };
  /** Merchandising */
  merchandising: {
    isFeatured: boolean;
    badge: string | null;
    customTag: string | null;
    marketingBadges: string[];
    trustLabels: string[];
    likelyToSellOut: boolean;
    bestSeller: boolean;
    topRated: boolean;
    officialGuide: boolean;
  };
  /** Bookable options */
  options: OTAOptionExport[];
  /** Pricing summary (from cheapest option) */
  pricing: {
    fromPrice: number;
    currency: string;
    pricingType: string | null;
  };
  /** Export metadata */
  exportMeta: {
    exportedAt: string;
    version: string;
    completenessScore: number;
    warnings: string[];
  };
}

export interface OTAOptionExport {
  optionId: string;
  title: string;
  shortDescription: string | null;
  status: string;
  isDefault: boolean;
  isPopular: boolean;
  pricing: {
    pricingType: string;
    basePrice: number;
    currency: string;
  };
  schedule: {
    hasDates: boolean;
    summary: string;
  };
  capacity: {
    summary: string;
  };
  cancellation: {
    summary: string;
    hours: number | null;
  };
  languages: string[];
  timeSlots: string[];
}

// ── Viator-specific export ──────────────────────────────────────────────────

export interface ViatorProductMapping {
  productCode: string;
  title: string;
  description: string | null;
  inclusions: string[];
  exclusions: string[];
  bookingQuestions: { questionType: string; required: boolean }[];
  options: ViatorOptionMapping[];
  logistics: {
    start: { type: 'MEET_AT_DEPARTURE_POINT' | 'PICKUP' | 'MEET_OR_PICKUP' };
  };
  pricing: {
    currency: string;
    startingPrice: number;
  };
  cancellationPolicy: {
    type: 'STANDARD' | 'CUSTOM' | 'ALL_SALES_FINAL';
    description: string | null;
  };
}

export interface ViatorOptionMapping {
  productOptionCode: string;
  title: string;
  description: string | null;
  languageGuides: { language: string; type: 'GUIDE' | 'AUDIO' | 'WRITTEN' }[];
}

// ── GetYourGuide-specific export ────────────────────────────────────────────

export interface GYGProductMapping {
  supplierId: string | null;
  title: string;
  abstract: string | null;
  description: string | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  categories: string[];
  options: GYGOptionMapping[];
  meetingPoint: {
    type: 'MEETING_POINT' | 'PICKUP' | 'BOTH';
    description: string | null;
  };
  cancellation: {
    cancellationType: 'FREE' | 'MODERATE' | 'STRICT' | 'NON_REFUNDABLE';
    hoursBeforeStart: number | null;
  };
}

export interface GYGOptionMapping {
  optionId: string;
  title: string;
  pricing: { amount: number; currency: string };
  availability: { hasSchedule: boolean };
}

// ── Klook-specific export ───────────────────────────────────────────────────

export interface KlookProductMapping {
  productId: string;
  title: string;
  description: string | null;
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  options: KlookOptionMapping[];
  instantConfirmation: boolean;
  cancellationPolicy: {
    freeCancellation: boolean;
    cutoffHours: number | null;
  };
}

export interface KlookOptionMapping {
  optionId: string;
  title: string;
  unitPrice: number;
  currency: string;
  availabilityType: 'START_TIME' | 'OPENING_HOURS';
}

// ── Helper: extract nested tourContent fields ───────────────────────────────

function asRecord(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function asStringList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((i): i is string => typeof i === 'string') : [];
}

function asString(v: unknown): string | null {
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function asBoolean(v: unknown): boolean {
  return v === true || v === 'true';
}

// ── Export completeness scoring ─────────────────────────────────────────────

function computeExportCompletenessScore(studio: SuperAdminTourStudio): number {
  let score = 0;
  const weights = {
    title: 10,
    description: 10,
    heroImage: 10,
    gallery: 5,
    highlights: 5,
    inclusions: 5,
    exclusions: 3,
    category: 5,
    hasOptions: 15,
    hasSchedule: 10,
    pricing: 10,
    cancellation: 5,
    meetingPoint: 5,
    trustSignals: 2,
  };

  if (studio.tour.title) score += weights.title;
  if (studio.description) score += weights.description;
  if (studio.heroImage) score += weights.heroImage;
  if (studio.gallery.length >= 3) score += weights.gallery;
  if (studio.highlights.length >= 3) score += weights.highlights;
  if (studio.includes.length > 0) score += weights.inclusions;
  if (studio.excludes.length > 0) score += weights.exclusions;
  if (studio.categoryId) score += weights.category;
  if (studio.options.length > 0) score += weights.hasOptions;
  if (studio.options.some((o) => o.scheduleSummary !== 'Schedule needed'))
    score += weights.hasSchedule;
  if (studio.price > 0) score += weights.pricing;

  const aboutActivity = asRecord(asRecord(studio.tourContent)?.aboutActivity);
  if (aboutActivity?.cancellation) score += weights.cancellation;
  if (studio.meetingPointsCount > 0) score += weights.meetingPoint;
  if (aboutActivity?.ticketType || aboutActivity?.confirmation) score += weights.trustSignals;

  return score;
}

function computeExportWarnings(studio: SuperAdminTourStudio): string[] {
  const warnings: string[] = [];
  if (!studio.tour.title) warnings.push('Missing product title');
  if (!studio.description) warnings.push('Missing product description');
  if (!studio.heroImage) warnings.push('Missing hero image');
  if (studio.gallery.length < 3) warnings.push('Fewer than 3 gallery images');
  if (studio.highlights.length < 3) warnings.push('Fewer than 3 highlights');
  if (studio.includes.length === 0) warnings.push('No inclusions defined');
  if (studio.options.length === 0) warnings.push('No bookable options');
  if (studio.price === 0) warnings.push('No pricing set');
  if (!studio.categoryId) warnings.push('No category assigned');

  const aboutActivity = asRecord(asRecord(studio.tourContent)?.aboutActivity);
  if (!aboutActivity?.cancellation) warnings.push('Missing cancellation label');
  if (!aboutActivity?.ticketType) warnings.push('Missing ticket type label');
  if (studio.meetingPointsCount === 0) warnings.push('No meeting points configured');

  const activeOpts = studio.options.filter((o) => o.status.toLowerCase() !== 'inactive');
  const noSchedule = activeOpts.filter((o) => o.scheduleSummary === 'Schedule needed');
  if (noSchedule.length > 0) {
    warnings.push(`${noSchedule.length} option(s) missing schedule`);
  }

  return warnings;
}

// ── Mapping: Option → OTAOptionExport ───────────────────────────────────────

function mapOptionExport(opt: TourStudioOptionCard, fallbackCurrency: string): OTAOptionExport {
  return {
    optionId: opt.id,
    title: opt.title,
    shortDescription: opt.description ?? null,
    status: opt.status,
    isDefault: opt.isDefault,
    isPopular: opt.isPopular,
    pricing: {
      pricingType: opt.pricingType ?? 'PER_PERSON',
      basePrice: opt.price ?? 0,
      currency: fallbackCurrency,
    },
    schedule: {
      hasDates: opt.scheduleSummary !== 'Schedule needed',
      summary: opt.scheduleSummary ?? '',
    },
    capacity: {
      summary: opt.capacitySummary ?? '',
    },
    cancellation: {
      summary: opt.cancellationSummary ?? '',
      hours: opt.cancellationHrs ?? null,
    },
    languages: opt.languages ?? [],
    timeSlots: opt.timeSlots ?? [],
  };
}

// ── Main export: Channel-neutral ────────────────────────────────────────────

export function exportTourForOTA(studio: SuperAdminTourStudio): OTAProductExport {
  const tourContent = asRecord(studio.tourContent);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const meetingInfo = asRecord(studio.meetingInfo);

  return {
    productId: studio.tour.id,
    title: studio.tour.title,
    slug: studio.slug,
    status: studio.status,
    shortDescription: asString(summary?.shortDescription),
    fullDescription: studio.description,
    category: {
      id: studio.categoryId,
      destinationId: studio.destinationId,
      locationId: studio.locationId,
    },
    duration: {
      label: studio.durationText,
      hours: studio.durationHours,
    },
    media: {
      heroImage: studio.heroImage,
      gallery: studio.gallery,
      videoUrl: studio.videoUrl,
    },
    highlights: studio.highlights,
    inclusions: studio.includes,
    exclusions: studio.excludes,
    importantInfo: studio.importantInfo,
    logistics: {
      meetingType: asString(meetingInfo?.meetingType),
      pickupDetails: asString(meetingInfo?.pickupDetails),
      meetingPointCount: studio.meetingPointsCount,
    },
    trustSignals: {
      cancellation: asString(aboutActivity?.cancellation),
      ticketType: asString(aboutActivity?.ticketType),
      confirmation: asString(aboutActivity?.confirmation),
      pickup: asString(aboutActivity?.pickup),
      accessibility: asString(aboutActivity?.accessibility),
      reserveNowPayLater: asBoolean(aboutActivity?.reserveNowPayLater),
    },
    merchandising: {
      isFeatured: studio.isFeatured,
      badge: studio.badge,
      customTag: studio.customTag,
      marketingBadges: asStringList(summary?.marketingBadges),
      trustLabels: asStringList(summary?.trustLabels),
      likelyToSellOut: asBoolean(summary?.likelyToSellOut),
      bestSeller: asBoolean(summary?.bestSeller),
      topRated: asBoolean(summary?.topRated),
      officialGuide: asBoolean(summary?.officialGuide),
    },
    options: studio.options.map((o) => mapOptionExport(o, studio.currency)),
    pricing: {
      fromPrice: studio.price,
      currency: studio.currency,
      pricingType: studio.pricingType,
    },
    exportMeta: {
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
      completenessScore: computeExportCompletenessScore(studio),
      warnings: computeExportWarnings(studio),
    },
  };
}

// ── Mapping: Tour → Viator ──────────────────────────────────────────────────

export function mapTourToViator(studio: SuperAdminTourStudio): ViatorProductMapping {
  const tourContent = asRecord(studio.tourContent);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const meetingInfo = asRecord(studio.meetingInfo);

  const meetingType = asString(meetingInfo?.meetingType);
  let viatorStartType: ViatorProductMapping['logistics']['start']['type'] =
    'MEET_AT_DEPARTURE_POINT';
  if (meetingType === 'PICKUP_ONLY') viatorStartType = 'PICKUP';
  else if (meetingType === 'MEET_OR_PICKUP') viatorStartType = 'MEET_OR_PICKUP';

  const cancellationText = asString(aboutActivity?.cancellation);
  let cancellationType: ViatorProductMapping['cancellationPolicy']['type'] = 'STANDARD';
  if (cancellationText?.toLowerCase().includes('non-refundable'))
    cancellationType = 'ALL_SALES_FINAL';
  else if (cancellationText) cancellationType = 'STANDARD';

  return {
    productCode: studio.tour.id,
    title: studio.tour.title,
    description: studio.description,
    inclusions: studio.includes,
    exclusions: studio.excludes,
    bookingQuestions: (studio.bookingQuestions ?? []).map((q) => ({
      questionType: 'TEXT',
      required: q.required ?? false,
    })),
    options: studio.options.map((opt) => ({
      productOptionCode: opt.id,
      title: opt.title,
      description: opt.description ?? null,
      languageGuides: (opt.languages ?? []).map((lang) => ({
        language: lang,
        type: 'GUIDE' as const,
      })),
    })),
    logistics: {
      start: { type: viatorStartType },
    },
    pricing: {
      currency: studio.currency,
      startingPrice: studio.price,
    },
    cancellationPolicy: {
      type: cancellationType,
      description: cancellationText,
    },
  };
}

// ── Mapping: Tour → GetYourGuide ────────────────────────────────────────────

export function mapTourToGYG(studio: SuperAdminTourStudio): GYGProductMapping {
  const tourContent = asRecord(studio.tourContent);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const meetingInfo = asRecord(studio.meetingInfo);

  const meetingType = asString(meetingInfo?.meetingType);
  let gygMeetingType: GYGProductMapping['meetingPoint']['type'] = 'MEETING_POINT';
  if (meetingType === 'PICKUP_ONLY') gygMeetingType = 'PICKUP';
  else if (meetingType === 'MEET_OR_PICKUP') gygMeetingType = 'BOTH';

  const cancellationText = asString(aboutActivity?.cancellation);
  let cancellationType: GYGProductMapping['cancellation']['cancellationType'] = 'FREE';
  let cancellationHours: number | null = null;
  if (cancellationText?.toLowerCase().includes('non-refundable')) {
    cancellationType = 'NON_REFUNDABLE';
  } else if (cancellationText?.toLowerCase().includes('72 hours')) {
    cancellationType = 'FREE';
    cancellationHours = 72;
  } else if (cancellationText?.toLowerCase().includes('48 hours')) {
    cancellationType = 'MODERATE';
    cancellationHours = 48;
  } else if (cancellationText?.toLowerCase().includes('24 hours')) {
    cancellationType = 'FREE';
    cancellationHours = 24;
  }

  return {
    supplierId: null,
    title: studio.tour.title,
    abstract: asString(summary?.shortDescription),
    description: studio.description,
    highlights: studio.highlights,
    inclusions: studio.includes,
    exclusions: studio.excludes,
    categories: studio.categoryId ? [studio.categoryId] : [],
    options: studio.options.map((opt) => ({
      optionId: opt.id,
      title: opt.title,
      pricing: { amount: opt.price ?? 0, currency: studio.currency },
      availability: { hasSchedule: opt.scheduleSummary !== 'Schedule needed' },
    })),
    meetingPoint: {
      type: gygMeetingType,
      description: asString(meetingInfo?.pickupDetails),
    },
    cancellation: {
      cancellationType,
      hoursBeforeStart: cancellationHours,
    },
  };
}

// ── Mapping: Tour → Klook ───────────────────────────────────────────────────

export function mapTourToKlook(studio: SuperAdminTourStudio): KlookProductMapping {
  const tourContent = asRecord(studio.tourContent);
  const aboutActivity = asRecord(tourContent?.aboutActivity);

  const cancellationText = asString(aboutActivity?.cancellation);
  const freeCancellation = cancellationText
    ? cancellationText.toLowerCase().includes('free')
    : false;
  let cutoffHours: number | null = null;
  const hoursMatch = cancellationText?.match(/(\d+)\s*hours?/i);
  if (hoursMatch) cutoffHours = parseInt(hoursMatch[1], 10);

  return {
    productId: studio.tour.id,
    title: studio.tour.title,
    description: studio.description,
    highlights: studio.highlights,
    inclusions: studio.includes,
    exclusions: studio.excludes,
    options: studio.options.map((opt) => ({
      optionId: opt.id,
      title: opt.title,
      unitPrice: opt.price ?? 0,
      currency: studio.currency,
      availabilityType: 'START_TIME' as const,
    })),
    instantConfirmation:
      asBoolean(aboutActivity?.confirmation) ||
      (asString(aboutActivity?.confirmation)?.toLowerCase().includes('instant') ?? false),
    cancellationPolicy: {
      freeCancellation,
      cutoffHours,
    },
  };
}

// ── Validation: Check OTA readiness ─────────────────────────────────────────

export interface OTAReadinessResult {
  ready: boolean;
  score: number;
  blockers: string[];
  warnings: string[];
  channelStatus: {
    viator: 'ready' | 'partial' | 'not-ready';
    gyg: 'ready' | 'partial' | 'not-ready';
    klook: 'ready' | 'partial' | 'not-ready';
  };
}

export function checkOTAReadiness(studio: SuperAdminTourStudio): OTAReadinessResult {
  const score = computeExportCompletenessScore(studio);
  const allWarnings = computeExportWarnings(studio);

  const blockers = allWarnings.filter(
    (w) =>
      w.includes('Missing product title') ||
      w.includes('No bookable options') ||
      w.includes('No pricing set') ||
      w.includes('Missing hero image')
  );

  const warnings = allWarnings.filter((w) => !blockers.includes(w));

  const channelReady = (threshold: number): 'ready' | 'partial' | 'not-ready' => {
    if (blockers.length > 0) return 'not-ready';
    if (score >= threshold) return 'ready';
    return 'partial';
  };

  return {
    ready: blockers.length === 0 && score >= 80,
    score,
    blockers,
    warnings,
    channelStatus: {
      viator: channelReady(75),
      gyg: channelReady(70),
      klook: channelReady(70),
    },
  };
}
