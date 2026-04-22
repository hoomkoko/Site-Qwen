import type { NormalizedTourOptionModel } from './option-authoring-normalizers';
import { normalizeTourOptionForAuthoring } from './option-authoring-normalizers';
import type { SuperAdminTourStudio } from './super-admin-studio-data';
import {
  TOUR_AUTHORING_FIELD_INVENTORY,
  type AuthoringFieldInventoryEntry,
} from './tour-authoring-field-inventory';

export interface NormalizedTourAuthoringModel {
  tour: {
    id: string;
    status: string;
    title: string;
    internalTitle: string | null;
    slug: string | null;
    subtitle: string | null;
    referenceCode: string | null;
    taxonomy: {
      categoryId: string | null;
      locationId: string | null;
      destinationId: string | null;
      tags: string[];
      travelerSegments: string[];
      seasonalTags: string[];
      activityStyles: string[];
      pickupClassification: string | null;
    };
    media: {
      heroImageId: string | null;
      galleryImageIds: string[];
      videoUrl: string | null;
      verticalVideoUrl: string | null;
      altPolicy: 'manual' | 'generated';
      altText: string | null;
      qualityNotes: string | null;
    };
    summary: {
      shortDescription: string | null;
      durationLabel: string | null;
      ticketTypeLabel: string | null;
      confirmationLabel: string | null;
      accessibilityLabel: string | null;
      trustLabels: string[];
      marketingBadges: string[];
    };
    aboutActivity: {
      freeCancellation: boolean;
      guideLabel: string | null;
      pickupLabel: string | null;
      reserveNowPayLater: boolean;
    };
    logistics: {
      meetingType: string | null;
      pickupDetails: string | null;
      arrivalGuidance: string | null;
      pickupTimingOffsetMinutes: number | null;
      customPickupEnabled: boolean;
      endsAtMeetingPoint: boolean;
      meetingPoints: Array<Record<string, unknown>>;
    };
    content: {
      description: string | null;
      highlights: string[];
      includes: string[];
      excludes: string[];
      itinerary: Array<Record<string, unknown>>;
      important: {
        whatToBring: string[];
        notAllowed: string[];
        notSuitableFor: string[];
        petPolicy: string | null;
        knowBeforeYouGo: string[];
      };
      faqs: Array<Record<string, unknown>>;
    };
    merchandising: {
      isFeatured: boolean;
      badge: string | null;
      customTag: string | null;
      metaTitle: string | null;
      metaDescription: string | null;
    };
    booking: {
      questions: Array<{ question: string; required: boolean }>;
      addons: Array<{
        id?: string;
        label: string;
        price: number;
        pricingMode: 'per_person' | 'per_booking' | 'quantity_based';
      }>;
    };
  };
  options: NormalizedTourOptionModel[];
}

export interface FieldMappingReport {
  total: number;
  mapped: number;
  inventory: AuthoringFieldInventoryEntry[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

function asBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === 'yes' || normalized === 'included';
  }
  return false;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => asString(item)).filter((item): item is string => Boolean(item));
}

function asRecordArray(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item));
}

export function normalizeTourStudioPayloadForAuthoring(
  studio: SuperAdminTourStudio
): NormalizedTourAuthoringModel {
  const tourContent = asRecord(studio.tourContent);
  const admin = asRecord(tourContent?.admin);
  const taxonomy = asRecord(tourContent?.taxonomy);
  const media = asRecord(tourContent?.media);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const important = asRecord(tourContent?.important);
  const seo = asRecord(tourContent?.seo);
  const faqs = asRecordArray(tourContent?.faqs);
  const meetingInfo = asRecord(studio.meetingInfo);

  return {
    tour: {
      id: studio.tour.id,
      status: studio.status,
      title: studio.tour.title,
      internalTitle: asString(admin?.internalTitle),
      slug: studio.slug,
      subtitle: studio.subtitle,
      referenceCode: asString(admin?.referenceCode),
      taxonomy: {
        categoryId: studio.categoryId,
        locationId: studio.locationId,
        destinationId: studio.destinationId,
        tags: asStringArray(taxonomy?.tags),
        travelerSegments: asStringArray(taxonomy?.audienceTags),
        seasonalTags: asStringArray(taxonomy?.seasonalityTags),
        activityStyles: asStringArray(taxonomy?.travelStyleTags),
        pickupClassification: asString(taxonomy?.pickupClassification),
      },
      media: {
        heroImageId: studio.heroImage,
        galleryImageIds: studio.gallery,
        videoUrl: studio.videoUrl,
        verticalVideoUrl: studio.verticalVideo,
        altPolicy: media?.altPolicy === 'manual' ? 'manual' : 'generated',
        altText: asString(media?.altText),
        qualityNotes: asString(media?.qualityNotes),
      },
      summary: {
        shortDescription: asString(summary?.shortDescription),
        durationLabel: studio.durationText,
        ticketTypeLabel: asString(aboutActivity?.ticketType),
        confirmationLabel: asString(aboutActivity?.confirmation),
        accessibilityLabel: asString(aboutActivity?.accessibility),
        trustLabels: asStringArray(summary?.trustLabels),
        marketingBadges: asStringArray(summary?.marketingBadges),
      },
      aboutActivity: {
        freeCancellation:
          asBoolean(aboutActivity?.freeCancellation) ||
          Boolean(asString(aboutActivity?.cancellation)),
        guideLabel: asString(asRecord(studio.guideInfo)?.guideLabel),
        pickupLabel: asString(aboutActivity?.pickup),
        reserveNowPayLater: aboutActivity?.reserveNowPayLater === true,
      },
      logistics: {
        meetingType: asString(meetingInfo?.meetingType),
        pickupDetails: asString(meetingInfo?.pickupDetails),
        arrivalGuidance: asString(meetingInfo?.arrivalGuidance),
        pickupTimingOffsetMinutes:
          typeof meetingInfo?.pickupTimingOffset === 'number'
            ? meetingInfo.pickupTimingOffset
            : null,
        customPickupEnabled: meetingInfo?.customPickupToggle === true,
        endsAtMeetingPoint: meetingInfo?.endAtMeetingPoint === true,
        meetingPoints: asRecordArray(meetingInfo?.meetingPoints),
      },
      content: {
        description: studio.description,
        highlights: studio.highlights,
        includes: studio.includes,
        excludes: studio.excludes,
        itinerary: studio.itineraryDraft,
        important: {
          whatToBring: asStringArray(important?.whatToBring),
          notAllowed: asStringArray(important?.notAllowed),
          notSuitableFor: asStringArray(important?.notSuitableFor),
          petPolicy: asString(important?.petPolicy) || null,
          knowBeforeYouGo: asStringArray(important?.knowBeforeYouGo),
        },
        faqs,
      },
      merchandising: {
        isFeatured: studio.isFeatured,
        badge: studio.badge,
        customTag: studio.customTag,
        metaTitle: asString(seo?.metaTitle),
        metaDescription: asString(seo?.metaDescription),
      },
      booking: {
        questions: studio.bookingQuestions,
        addons: studio.addons,
      },
    },
    options: studio.options.map((option) =>
      normalizeTourOptionForAuthoring(option, studio.tour.id)
    ),
  };
}

export function buildAuthoringFieldMappingReport(): FieldMappingReport {
  return {
    total: TOUR_AUTHORING_FIELD_INVENTORY.length,
    mapped: TOUR_AUTHORING_FIELD_INVENTORY.filter((entry) => Boolean(entry.normalizedPath)).length,
    inventory: TOUR_AUTHORING_FIELD_INVENTORY,
  };
}
