'use client';

import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { type StudioMutationState, updateTourStudioAction } from '@/app/(protected)/tours/actions';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';
import { StatusBadge } from '@/components/shell/status-badge';
import { UnsavedChangesBar } from '@/components/ui/control-plane-primitives';
import { InlineRepeaterTable, type RowData } from '@/components/data/inline-repeater-table';
import {
  MediaPickerField,
  MediaPickerMultiField,
  type MediaPickerAsset,
} from '@/components/feature/media/media-picker-field';
import { GoogleMapsPicker } from '@/components/forms/google-maps-picker';
import { TaxonomyMultiSelect } from '@/components/forms/taxonomy-multi-select';
import { useToast } from '@/components/ui/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import {
  FAQ_ROW_KEYS,
  ITINERARY_ROW_KEYS,
  recoverSerializedRepeaterRow,
} from '@/lib/inline-repeater-row-recovery';
import type { SuperAdminTourStudio, TourStudioOptionCard } from '@/lib/super-admin-studio-data';
import {
  GYG_AUDIENCE_TAGS,
  GYG_DIETARY_RESTRICTIONS,
  GYG_KEYWORD_TAXONOMY,
  GYG_MEAL_TYPES,
  GYG_MUST_BRING,
  GYG_NOT_ALLOWED,
  GYG_NOT_SUITABLE_FOR,
  GYG_SEASONALITY_TAGS,
  GYG_TRAVEL_STYLE_TAGS,
} from '@/lib/gyg-taxonomies';

import {
  BADGE_PRESETS,
  TAG_PRESETS,
  MARKETING_BADGE_PRESETS,
  TRUST_LABEL_PRESETS,
  LISTING_POSTURE_PRESETS,
  LISTING_POSTURE_LABELS,
  isKnownMarketingBadge,
  isKnownTrustLabel,
} from '@/lib/merchandising-taxonomy';

import { GuardedBackLink } from './guarded-back-link';
import { StudioSubmitButton } from './studio-submit-button';
import { getTourStudioSectionCompletion } from './tour-studio-completion';
import {
  asBoolean,
  asRecord,
  asRecordArray,
  asString,
  asStringList,
  createRowId,
  joinLines,
} from './studio-data-helpers';
import {
  DEFAULT_TOUR_STUDIO_SECTION,
  TOUR_STUDIO_SECTIONS,
  type TourStudioSection,
} from './tour-studio-sections';

const initialState: StudioMutationState = { status: 'idle', message: '' };

// --- Serialisers for InlineRepeaterTable initial values ----------------------

function parseItineraryRows(value: SuperAdminTourStudio['itineraryDraft']): RowData[] {
  return value.map((item, i) => {
    const recovered = recoverSerializedRepeaterRow(item, 'title', ITINERARY_ROW_KEYS);

    return {
      id: createRowId('itinerary', i),
      title: asString(recovered.title),
      description: asString(recovered.description),
      duration: asString(recovered.duration),
      type: asString(recovered.type),
      lat: asString(recovered.lat),
      lng: asString(recovered.lng),
    };
  });
}

function parseFaqRows(value: unknown): RowData[] {
  return asRecordArray(value).map((record, i) => {
    const recovered = recoverSerializedRepeaterRow(record, 'question', FAQ_ROW_KEYS);

    return {
      id: createRowId('faq', i),
      question: asString(recovered.question),
      answer: asString(recovered.answer),
    };
  });
}

// --- Column definitions for InlineRepeaterTable ------------------------------

const itineraryColumns = [
  { key: 'title', label: 'Stop title', type: 'text' as const, placeholder: 'e.g. Eiffel Tower' },
  { key: 'description', label: 'Description', type: 'textarea' as const },
  {
    key: 'duration',
    label: 'Duration',
    type: 'text' as const,
    placeholder: '45 min',
    width: '100px',
  },
  {
    key: 'type',
    label: 'Type',
    type: 'select' as const,
    options: [
      { value: 'visit', label: 'Visit' },
      { value: 'transit', label: 'Transit' },
      { value: 'activity', label: 'Activity' },
      { value: 'meal', label: 'Meal' },
      { value: 'hotel', label: 'Hotel' },
    ],
    width: '110px',
  },
];

const faqColumns = [
  {
    key: 'question',
    label: 'Question',
    type: 'text' as const,
    placeholder: 'e.g. Is transport included?',
  },
  { key: 'answer', label: 'Answer', type: 'textarea' as const },
];

// --- Section definitions ------------------------------------------------------

function toCanonicalTourStudioSection(section: TourStudioSection | undefined): TourStudioSection {
  return section ?? DEFAULT_TOUR_STUDIO_SECTION;
}

// --- Content scoring ----------------------------------------------------------

function getDefaultOption(studio: SuperAdminTourStudio): TourStudioOptionCard | null {
  return studio.options.find((option) => option.isDefault) ?? studio.options[0] ?? null;
}

function getCompletionPercent(
  sectionStatus: Record<TourStudioSection, 'ready' | 'watch' | 'blocked'>
) {
  const readyCount = TOUR_STUDIO_SECTIONS.filter(([id]) => sectionStatus[id] === 'ready').length;
  return Math.round((readyCount / TOUR_STUDIO_SECTIONS.length) * 100);
}

function generateSlugFromTitle(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function splitEmergencyContact(value: string) {
  const trimmed = value.trim();
  const match = trimmed.match(/^(\+\d+)\s*(.*)$/);
  if (!match) {
    return { code: '+90', detail: trimmed };
  }

  return {
    code: match[1],
    detail: match[2].trim(),
  };
}

function deriveMediaAltText(title: string, subtitle: string) {
  const parts = [title.trim(), subtitle.trim()].filter(Boolean);
  return parts.join(' - ');
}

function deriveMediaTags(title: string, subtitle: string, highlights: string[]) {
  return [title.trim(), subtitle.trim(), ...highlights.map((item) => item.trim())].filter(Boolean);
}

type TourMeetingType = 'MEET_AT_POINT' | 'PICKUP_ONLY' | 'MEET_OR_PICKUP';

type MapLocationSelection = {
  lat: string;
  lng: string;
  address: string;
};

type MeetingPointRow = {
  id: string;
  address: string;
  instructions: string;
  lat: string;
  lng: string;
  mapUrl: string;
};

function normalizeTourMeetingType(value: string): TourMeetingType {
  if (value === 'PICKUP_ONLY' || value === 'MEET_OR_PICKUP') {
    return value;
  }

  return 'MEET_AT_POINT';
}

function toNumericFieldString(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  return '';
}

function buildMeetingPointMapUrl(lat: string, lng: string) {
  const normalizedLat = lat.trim();
  const normalizedLng = lng.trim();

  if (!normalizedLat || !normalizedLng) {
    return '';
  }

  return `https://www.google.com/maps?q=${encodeURIComponent(`${normalizedLat},${normalizedLng}`)}`;
}

function parseMeetingPointRows(value: unknown): MeetingPointRow[] {
  return asRecordArray(value)
    .map((record, index) => {
      const address = asString(record.address);
      if (!address) {
        return null;
      }

      const lat = toNumericFieldString(record.lat);
      const lng = toNumericFieldString(record.lng);

      return {
        id: asString(record.id) || createRowId('meeting-point', index),
        address,
        instructions: asString(record.instructions),
        lat,
        lng,
        mapUrl: asString(record.mapUrl) || buildMeetingPointMapUrl(lat, lng),
      };
    })
    .filter((row): row is MeetingPointRow => Boolean(row));
}

function serializeMeetingPointRows(rows: MeetingPointRow[]) {
  return rows
    .map((row) => {
      const latValue = row.lat.trim();
      const lngValue = row.lng.trim();
      const lat = latValue ? Number(latValue) : null;
      const lng = lngValue ? Number(lngValue) : null;

      return {
        id: row.id,
        address: row.address.trim(),
        instructions: row.instructions.trim() || null,
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
        mapUrl: row.mapUrl.trim() || buildMeetingPointMapUrl(row.lat, row.lng) || null,
      };
    })
    .filter((row) => row.address.length > 0);
}

// --- Tour Studio form ---------------------------------------------------------

// --- Main component -----------------------------------------------------------

export function TourStudioEditorForm({
  studio,
  mediaAssets,
  initialSection,
  requestedSection,
  dialogMode,
  showInternalHeader = true,
  onSectionChange,
  onDirtyChange,
  onOpenOptions,
  onSaveSuccess,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  initialSection?: TourStudioSection;
  requestedSection?: TourStudioSection;
  dialogMode?: boolean;
  showInternalHeader?: boolean;
  showInternalSectionNav?: boolean;
  onSectionChange?: (section: TourStudioSection) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onOpenOptions?: (optionId?: string) => void;
  onSaveSuccess?: () => void;
}) {
  const [state, formAction] = useActionState(updateTourStudioAction, initialState);
  const saveIntentInputRef = useRef<HTMLInputElement>(null);
  const [activeSection, setActiveSection] = useState<TourStudioSection | null>(
    initialSection ?? DEFAULT_TOUR_STUDIO_SECTION
  );
  const formRef = useRef<HTMLFormElement>(null);
  const currentSection: TourStudioSection | null = requestedSection
    ? toCanonicalTourStudioSection(requestedSection)
    : activeSection
      ? toCanonicalTourStudioSection(activeSection)
      : null;

  const { isDirty, markDirty, markClean } = useUnsavedChanges();
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const toast = useToast();
  const handleSectionSelect = useCallback(
    (section: TourStudioSection) => {
      setActiveSection(section);
      onSectionChange?.(section);
    },
    [onSectionChange]
  );

  useEffect(() => {
    if (state.status === 'success') {
      toast.success(state.message || 'Tour saved.');
      markClean();
      if (state.redirectTo) {
        // markClean() synchronously sets isDirtyRef.current = false so the
        // beforeunload handler won't block navigation.
        window.location.assign(state.redirectTo);
        return;
      }
      onSaveSuccess?.();
      return;
    }

    if (state.status === 'error') {
      toast.error(state.message || 'Save failed. Please try again.');
    }
  }, [markClean, onSaveSuccess, state, toast]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const tourContent = asRecord(studio.tourContent);
  const admin = asRecord(tourContent?.admin);
  const summary = asRecord(tourContent?.summary);
  const inclusions = asRecord(tourContent?.inclusions);
  const importantDetails = asRecord(tourContent?.important);
  const seo = asRecord(tourContent?.seo);
  const meetingInfoRecord = asRecord(studio.meetingInfo);
  const productLanguageValue = asString(admin?.productLanguage) ?? '';

  // -- Controlled InlineRepeaterTable state ---------------------------------
  const [itineraryRows, setItineraryRows] = useState<RowData[]>(() =>
    parseItineraryRows(studio.itineraryDraft)
  );
  const [faqRows, setFaqRows] = useState<RowData[]>(() => parseFaqRows(tourContent?.faqs));
  const [meetingTypeValue, setMeetingTypeValue] = useState<TourMeetingType>(() =>
    normalizeTourMeetingType(asString(meetingInfoRecord?.meetingType))
  );
  const [pickupDetailsValue, setPickupDetailsValue] = useState<string>(() =>
    asString(meetingInfoRecord?.pickupDetails)
  );
  const [pickupGeneralAreasState, setPickupGeneralAreasState] = useState<boolean>(() =>
    asBoolean(meetingInfoRecord?.pickupGeneralAreas)
  );
  const [pickupSpecificLocationsValue, setPickupSpecificLocationsValue] = useState<string>(() =>
    joinLines(asStringList(meetingInfoRecord?.pickupSpecificLocs))
  );
  const [allowCustomPickupState, setAllowCustomPickupState] = useState<boolean>(
    () =>
      asBoolean(meetingInfoRecord?.allowCustomPickup) ||
      asBoolean(meetingInfoRecord?.customPickupToggle)
  );
  const [pickupStartValueState, setPickupStartValueState] = useState<string>(() => {
    const explicitValue = toNumericFieldString(meetingInfoRecord?.pickupStartValue);
    if (explicitValue) {
      return explicitValue;
    }

    return toNumericFieldString(meetingInfoRecord?.pickupTimingOffset);
  });
  const [pickupStartUnitState, setPickupStartUnitState] = useState<'minutes' | 'hours'>(() =>
    asString(meetingInfoRecord?.pickupStartUnit) === 'hours' ? 'hours' : 'minutes'
  );
  const [endAtMeetingPointState, setEndAtMeetingPointState] = useState<boolean>(
    () => meetingInfoRecord?.endAtMeetingPoint !== false
  );
  const [meetingPointRows, setMeetingPointRows] = useState<MeetingPointRow[]>(() =>
    parseMeetingPointRows(meetingInfoRecord?.meetingPoints)
  );
  const [meetingMapEditor, setMeetingMapEditor] = useState<{
    mode: 'create' | 'edit';
    pointId: string | null;
    location: MapLocationSelection;
  } | null>(null);

  // -- Conditional form behavior state --------------------------------------
  const [isFeaturedState, setIsFeaturedState] = useState<boolean>(() => studio.isFeatured);
  const [videoUrlState, setVideoUrlState] = useState<string>(studio.videoUrl ?? '');
  const [verticalVideoState, setVerticalVideoState] = useState<string>(studio.verticalVideo ?? '');
  const [foodIncludedState, setFoodIncludedState] = useState<boolean>(() =>
    Boolean(inclusions?.foodIncluded)
  );
  const [drinksIncludedState, setDrinksIncludedState] = useState<boolean>(() =>
    Boolean(asString(inclusions?.drinksIncluded))
  );
  const [showDietaryRestrictionsState, setShowDietaryRestrictionsState] = useState<boolean>(
    () => asStringList(inclusions?.dietaryRestrictions).length > 0
  );
  const emergencyContactInitial = splitEmergencyContact(
    asString(importantDetails?.emergencyContact)
  );
  const [petFriendlyState, setPetFriendlyState] = useState<boolean>(
    () => asString(importantDetails?.petPolicy).trim().length > 0
  );
  const [petPolicyValue, setPetPolicyValue] = useState<string>(() =>
    asString(importantDetails?.petPolicy)
  );
  const [knowBeforeYouGoValue, setKnowBeforeYouGoValue] = useState<string>(() =>
    joinLines(asStringList(importantDetails?.knowBeforeYouGo))
  );
  const [voucherNotesValue, setVoucherNotesValue] = useState<string>(() =>
    asString(importantDetails?.voucherNotes)
  );
  const [emergencyContactCode, setEmergencyContactCode] = useState<string>(
    emergencyContactInitial.code
  );
  const [emergencyContactDetail, setEmergencyContactDetail] = useState<string>(
    emergencyContactInitial.detail
  );
  const [titleValue, setTitleValue] = useState<string>(studio.tour.title);
  const [subtitleValue, setSubtitleValue] = useState<string>(studio.subtitle ?? '');
  const [highlightsValue, setHighlightsValue] = useState<string>(joinLines(studio.highlights));
  const [slugValue, setSlugValue] = useState<string>(
    studio.slug?.trim() || generateSlugFromTitle(studio.tour.title)
  );
  const [slugManuallyEdited, setSlugManuallyEdited] = useState<boolean>(() => {
    const currentSlug = studio.slug?.trim() ?? '';
    if (!currentSlug) {
      return false;
    }

    return currentSlug !== generateSlugFromTitle(studio.tour.title);
  });
  const defaultOption = useMemo(() => getDefaultOption(studio), [studio]);
  const generatedMediaAltText = useMemo(
    () => deriveMediaAltText(titleValue, subtitleValue),
    [titleValue, subtitleValue]
  );
  const generatedMediaTags = useMemo(
    () =>
      deriveMediaTags(
        titleValue,
        subtitleValue,
        highlightsValue
          .split('\n')
          .map((item) => item.trim())
          .filter(Boolean)
      ),
    [titleValue, subtitleValue, highlightsValue]
  );

  const [addStopOpen, setAddStopOpen] = useState(false);
  const [pendingStopLocation, setPendingStopLocation] = useState<{
    lat: string;
    lng: string;
    address: string;
  } | null>(null);
  const [pendingStopTitle, setPendingStopTitle] = useState('');
  const meetingPointsValue = useMemo(
    () => JSON.stringify(serializeMeetingPointRows(meetingPointRows)),
    [meetingPointRows]
  );
  const primaryMeetingPoint = meetingPointRows[0] ?? null;
  const additionalMeetingPoints = primaryMeetingPoint ? meetingPointRows.slice(1) : [];

  const handleItineraryLocationPicked = useCallback(
    (location: { lat: string; lng: string; address: string }) => {
      setPendingStopLocation(location);
      setPendingStopTitle((t) => (t ? t : location.address));
    },
    []
  );

  const handleConfirmAddStop = useCallback(() => {
    if (!pendingStopLocation) return;
    setItineraryRows((rows) => [
      ...rows,
      {
        id: createRowId('itinerary', rows.length),
        title: pendingStopTitle.trim() || pendingStopLocation.address,
        description: '',
        duration: '',
        type: 'visit',
        lat: pendingStopLocation.lat,
        lng: pendingStopLocation.lng,
      },
    ]);
    setPendingStopLocation(null);
    setPendingStopTitle('');
    setAddStopOpen(false);
    markDirty();
  }, [pendingStopLocation, pendingStopTitle, markDirty]);

  const handleCancelAddStop = useCallback(() => {
    setAddStopOpen(false);
    setPendingStopLocation(null);
    setPendingStopTitle('');
  }, []);

  const updateMeetingPointRow = useCallback(
    (pointId: string, patch: Partial<MeetingPointRow>) => {
      setMeetingPointRows((rows) =>
        rows.map((row) => {
          if (row.id !== pointId) {
            return row;
          }

          const nextRow = {
            ...row,
            ...patch,
          };

          return {
            ...nextRow,
            mapUrl: buildMeetingPointMapUrl(nextRow.lat, nextRow.lng),
          };
        })
      );
      markDirty();
    },
    [markDirty]
  );

  const handleOpenMeetingPointMap = useCallback(
    (pointId?: string) => {
      setMeetingMapEditor(() => {
        if (!pointId) {
          return {
            mode: 'create' as const,
            pointId: null,
            location: { lat: '', lng: '', address: '' },
          };
        }

        const selectedPoint = meetingPointRows.find((point) => point.id === pointId);
        return {
          mode: 'edit' as const,
          pointId,
          location: {
            lat: selectedPoint?.lat ?? '',
            lng: selectedPoint?.lng ?? '',
            address: selectedPoint?.address ?? '',
          },
        };
      });
    },
    [meetingPointRows]
  );

  const handleMeetingMapLocationChange = useCallback((location: MapLocationSelection) => {
    setMeetingMapEditor((current) =>
      current
        ? {
            ...current,
            location,
          }
        : {
            mode: 'create',
            pointId: null,
            location,
          }
    );
  }, []);

  const handleApplyMeetingPointMap = useCallback(() => {
    if (!meetingMapEditor) {
      return;
    }

    if (!meetingMapEditor.location.address.trim()) {
      toast.error('Select a point on the map before saving the meeting location.');
      return;
    }

    setMeetingPointRows((rows) => {
      const nextMapUrl = buildMeetingPointMapUrl(
        meetingMapEditor.location.lat,
        meetingMapEditor.location.lng
      );

      if (meetingMapEditor.mode === 'edit' && meetingMapEditor.pointId) {
        return rows.map((row) =>
          row.id === meetingMapEditor.pointId
            ? {
                ...row,
                address: meetingMapEditor.location.address,
                lat: meetingMapEditor.location.lat,
                lng: meetingMapEditor.location.lng,
                mapUrl: nextMapUrl,
              }
            : row
        );
      }

      return [
        ...rows,
        {
          id: createRowId('meeting-point', rows.length),
          address: meetingMapEditor.location.address,
          instructions: '',
          lat: meetingMapEditor.location.lat,
          lng: meetingMapEditor.location.lng,
          mapUrl: nextMapUrl,
        },
      ];
    });

    setMeetingMapEditor(null);
    markDirty();
  }, [markDirty, meetingMapEditor, toast]);

  const handleRemoveMeetingPoint = useCallback(
    (pointId: string) => {
      setMeetingPointRows((rows) => rows.filter((row) => row.id !== pointId));
      setMeetingMapEditor((current) => (current?.pointId === pointId ? null : current));
      markDirty();
    },
    [markDirty]
  );

  // -- Controlled merchandising preset state --------------------------------
  const [selectedMarketingBadges, setSelectedMarketingBadges] = useState<Set<string>>(() => {
    const existing = asStringList(summary?.marketingBadges);
    return new Set(existing.filter((v) => isKnownMarketingBadge(v)));
  });
  const [selectedTrustLabels, setSelectedTrustLabels] = useState<Set<string>>(() => {
    const existing = asStringList(summary?.trustLabels);
    return new Set(existing.filter((v) => isKnownTrustLabel(v)));
  });

  const marketingBadgesValue = useMemo(
    () => [...selectedMarketingBadges].join('\n'),
    [selectedMarketingBadges]
  );

  const trustLabelsValue = useMemo(
    () => [...selectedTrustLabels].join('\n'),
    [selectedTrustLabels]
  );

  const sectionStatus = useMemo(() => getTourStudioSectionCompletion(studio), [studio]);
  const completionPct = getCompletionPercent(sectionStatus);
  const currentSectionIndex = TOUR_STUDIO_SECTIONS.findIndex(([id]) => id === currentSection);
  const nextSection =
    currentSectionIndex >= 0 && currentSectionIndex < TOUR_STUDIO_SECTIONS.length - 1
      ? TOUR_STUDIO_SECTIONS[currentSectionIndex + 1]?.[0]
      : null;
  const canContinueFromSection = useCallback(
    (section: TourStudioSection | null) => {
      const form = formRef.current;
      if (!form || !section) return true;

      const formData = new FormData(form);
      if (section === 'locations') {
        const destinationId = (formData.get('destinationId') as string | null)?.trim();
        const locationId = (formData.get('locationId') as string | null)?.trim();
        if (!destinationId || !locationId) {
          toast.error('Select the destination and primary location before continuing.');
          return false;
        }
      }

      return true;
    },
    [toast]
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      className="studio-form studio-guided-form"
      onChange={markDirty}
    >
      <input type="hidden" name="tourId" value={studio.tour.id} />
      <input type="hidden" name="status" value={studio.status || 'draft'} />
      <input type="hidden" name="productLanguage" value={productLanguageValue} />
      <input type="hidden" name="categoryId" value={studio.categoryId ?? ''} />
      {/* saveIntent is set by button onClick handlers before form submission */}
      <input type="hidden" name="saveIntent" ref={saveIntentInputRef} defaultValue="stay" />
      {showInternalHeader ? (
        <header className="studio-guided-form-header">
          <div>
            <span className="panel-kicker">Tour Studio</span>
            <h2>Product workflow</h2>
            <p className="field-hint">
              Follow the approved 7-step product flow, then manage sellable options from the final
              step.
            </p>
            {!dialogMode && (
              <GuardedBackLink href="/tours" confirmDiscard={confirmDiscard}>
                Back to tours
              </GuardedBackLink>
            )}
          </div>
          <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
        </header>
      ) : null}
      {state.status === 'error' ? (
        <p className="form-alert form-alert-error" role="alert">
          {state.message || 'Save failed. Please review the form and try again.'}
        </p>
      ) : null}
      <div className="ts-product-wizard-shell">
        <aside className="ts-product-progress-card" aria-label="Product progress">
          <div className="ts-product-progress-top">
            <span className="ts-option-progress-kicker">Current product</span>
            <strong>{studio.tour.title || 'Untitled product'}</strong>
            <p>{completionPct}% complete</p>
          </div>
          <div className="ts-option-progress-meter" aria-hidden="true">
            <span style={{ width: `${completionPct}%` }} />
          </div>
          <div className="ts-option-progress-list">
            {TOUR_STUDIO_SECTIONS.map(([id, label], index) => (
              <button
                key={id}
                type="button"
                className="ts-option-progress-step"
                data-active={currentSection === id ? 'true' : undefined}
                data-state={sectionStatus[id]}
                onClick={() => handleSectionSelect(id)}
              >
                <span className="ts-option-progress-step-num">{index + 1}</span>
                <span className="ts-option-progress-step-copy">
                  <strong>{label}</strong>
                  <span>
                    {sectionStatus[id] === 'ready'
                      ? 'Ready'
                      : sectionStatus[id] === 'blocked'
                        ? 'Needs attention'
                        : 'In progress'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </aside>
        <div className="ts-product-wizard-main">
          {/* -- Media ------------------------------------------------------------ */}
          <section
            id="tour-media"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'photos' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Photos</h3>
              <StatusBadge tone={sectionStatus.photos}>{sectionStatus.photos}</StatusBadge>
            </div>
            <p>
              Use a richer, instructional media step with requirements, examples, and confirmation
              before publishing.
            </p>
            <div className="studio-form-grid">
              <div className="field field-span-full">
                <span>Photo requirements</span>
                <ul className="studio-locked-row-list">
                  <li>Use bright, landscape imagery with no watermarks or logos.</li>
                  <li>Keep at least five strong gallery images when possible.</li>
                  <li>Show the actual experience rather than generic destination shots.</li>
                </ul>
              </div>
              <label className="field field-span-full">
                <span>Example references</span>
                <textarea
                  name="photoExamples"
                  rows={3}
                  defaultValue={joinLines(asStringList(asRecord(tourContent?.media)?.examples))}
                />
              </label>
              <div className="field-span-full">
                <MediaPickerField
                  name="mainImage"
                  label="Hero image"
                  defaultValue={studio.heroImage ?? ''}
                  assets={mediaAssets}
                  uploadCategory="tour-hero"
                  hint="Primary hero shown on listing cards and tour detail pages."
                  onChange={markDirty}
                />
              </div>
              <div className="field-span-full">
                <MediaPickerMultiField
                  name="gallery"
                  label="Gallery images"
                  defaultValue={joinLines(studio.gallery)}
                  assets={mediaAssets}
                  uploadCategory="tour-gallery"
                  hint="Additional images for the gallery carousel (one per line, or browse to select)."
                  onChange={markDirty}
                />
              </div>
              <input type="hidden" name="mediaAltText" value={generatedMediaAltText} />
              <input type="hidden" name="mediaTags" value={joinLines(generatedMediaTags)} />
              <input type="hidden" name="mediaQualityNotes" value="" />
              <div className="field field-span-full">
                <span>Media details</span>
                <span className="field-hint">
                  Alt text and media tags are generated automatically from the tour title and
                  content.
                </span>
              </div>
              <label className="studio-checkbox field-span-full">
                <input
                  type="checkbox"
                  name="photoCopyrightConfirmed"
                  defaultChecked={Boolean(asRecord(tourContent?.media)?.copyrightConfirmed)}
                />
                <span>I confirm these photos can be used for SeaLand product publishing.</span>
              </label>
              <label className="studio-checkbox field-span-full">
                <input
                  type="checkbox"
                  name="photoRequirementsAccepted"
                  defaultChecked={Boolean(asRecord(tourContent?.media)?.requirementsAccepted)}
                />
                <span>I reviewed the photo quality and compliance requirements.</span>
              </label>
              <label className="field">
                <span>Video URL</span>
                <input
                  type="text"
                  inputMode="url"
                  name="videoUrl"
                  defaultValue={studio.videoUrl ?? ''}
                  onChange={(event) => {
                    setVideoUrlState(event.target.value);
                    markDirty();
                  }}
                />
              </label>
              <label className="field">
                <span>Vertical video</span>
                <MediaPickerField
                  name="verticalVideo"
                  defaultValue={studio.verticalVideo ?? ''}
                  assets={mediaAssets}
                  uploadCategory="tour-vertical-video"
                  mediaKind="video"
                  placeholder="Paste video URL"
                  onChange={markDirty}
                  onValueChange={setVerticalVideoState}
                />
              </label>
            </div>
            {videoUrlState.trim() || verticalVideoState.trim() ? (
              <div className="field field-span-full">
                <span className="studio-preset-label">Video preview</span>
                <p className="field-hint">
                  {videoUrlState.trim()
                    ? `Primary: ${videoUrlState.trim()}`
                    : `Vertical: ${verticalVideoState.trim()}`}
                </p>
                <a
                  className="control-secondary-link"
                  href={(videoUrlState.trim() || verticalVideoState.trim()) as string}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open video
                </a>
              </div>
            ) : null}
          </section>

          <input
            type="hidden"
            name="optionsOrder"
            value={studio.options.map((o) => o.id).join(',')}
          />

          {/* Highlights */}
          <section
            id="tour-highlights"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'main-information' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Main information</h3>
              <StatusBadge tone={sectionStatus['main-information']}>
                {sectionStatus['main-information']}
              </StatusBadge>
            </div>
            <p>
              Write the product title, subtitle, selling highlights, and editorial overview like a
              guided supplier-facing content step.
            </p>
            <div className="studio-balanced-grid studio-readable-stack">
              <div className="field-group studio-section-card">
                <div className="studio-section-card-head">
                  <div>
                    <h4>Identity</h4>
                    <p>Keep the core storefront fields aligned and easy to scan.</p>
                  </div>
                </div>
                <div className="studio-form-grid studio-form-grid-compact studio-readable-fields">
                  <label className="field field-span-full">
                    <span>Title</span>
                    <input
                      type="text"
                      name="title"
                      value={titleValue}
                      onChange={(event) => {
                        const nextTitle = event.target.value;
                        const nextGeneratedSlug = generateSlugFromTitle(nextTitle);

                        setTitleValue(nextTitle);
                        if (!slugManuallyEdited || !slugValue.trim()) {
                          setSlugValue(nextGeneratedSlug);
                        }
                        markDirty();
                      }}
                      required
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>Subtitle</span>
                    <input
                      type="text"
                      name="subtitle"
                      value={subtitleValue}
                      onChange={(event) => {
                        setSubtitleValue(event.target.value);
                        markDirty();
                      }}
                    />
                  </label>
                  <label className="field">
                    <span>Marketing duration label</span>
                    <input
                      type="text"
                      name="durationText"
                      defaultValue={studio.durationText ?? ''}
                    />
                  </label>
                  <label className="field">
                    <span>Slug</span>
                    <input
                      type="text"
                      name="slug"
                      value={slugValue}
                      onChange={(event) => {
                        const nextSlug = event.target.value;
                        const generatedSlug = generateSlugFromTitle(titleValue);

                        setSlugValue(nextSlug);
                        setSlugManuallyEdited(
                          Boolean(nextSlug.trim()) && nextSlug !== generatedSlug
                        );
                        markDirty();
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="field-group studio-section-card">
                <div className="studio-section-card-head">
                  <div>
                    <h4>Editorial overview</h4>
                    <p>Balance short selling copy with the long-form storefront narrative.</p>
                  </div>
                </div>
                <div className="studio-form-grid studio-form-grid-single">
                  <label className="field field-span-full">
                    <span>Short description</span>
                    <textarea
                      name="shortDescription"
                      rows={3}
                      defaultValue={asString(summary?.shortDescription)}
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>Long description</span>
                    <textarea name="description" rows={6} defaultValue={studio.description ?? ''} />
                  </label>
                </div>
              </div>
              <div className="field-group studio-section-card field-span-full">
                <div className="studio-section-card-head">
                  <div>
                    <h4>Selling highlights</h4>
                    <p>Keep the strongest guest-facing bullets together in one readable block.</p>
                  </div>
                </div>
                <label className="field field-span-full">
                  <span>Highlights</span>
                  <textarea
                    name="highlights"
                    rows={4}
                    value={highlightsValue}
                    onChange={(event) => {
                      setHighlightsValue(event.target.value);
                      markDirty();
                    }}
                  />
                </label>
              </div>
            </div>
          </section>

          {/* Includes / Excludes */}
          <section
            id="tour-includes-excludes"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'inclusions' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Inclusions</h3>
              <StatusBadge tone={sectionStatus.inclusions}>{sectionStatus.inclusions}</StatusBadge>
            </div>
            <p>
              Clarify what guests get, then enrich food and drink details with structured inclusion
              fields.
            </p>
            <div className="studio-form-grid">
              <label className="field">
                <span>Includes</span>
                <textarea name="includes" rows={4} defaultValue={joinLines(studio.includes)} />
              </label>
              <div className="field field-span-full inclusion-detail-panel">
                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox field-span-full">
                    <input
                      type="checkbox"
                      name="foodIncluded"
                      checked={foodIncludedState}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setFoodIncludedState(checked);
                        if (!checked) {
                          setDrinksIncludedState(false);
                          setShowDietaryRestrictionsState(false);
                        }
                        markDirty();
                      }}
                    />
                    <span>Food is included</span>
                  </label>
                </div>
                {!foodIncludedState ? (
                  <>
                    <input type="hidden" name="mealTypes" value="" />
                    <input type="hidden" name="mealFormat" value="" />
                    <input type="hidden" name="drinksIncluded" value="" />
                    <input type="hidden" name="dietaryRestrictions" value="" />
                  </>
                ) : (
                  <>
                    <TaxonomyMultiSelect
                      name="mealTypes"
                      label="Type of meal"
                      options={GYG_MEAL_TYPES}
                      defaultValue={joinLines(asStringList(inclusions?.mealTypes))}
                      hint="Choose one or more meal categories for this activity."
                      maxItems={13}
                      onChange={markDirty}
                    />
                    <label className="field">
                      <span>Format</span>
                      <input
                        type="text"
                        name="mealFormat"
                        defaultValue={asString(inclusions?.mealFormat)}
                        placeholder="e.g. buffet, tasting menu, family-style"
                      />
                    </label>
                    <div className="field">
                      <span className="field-label">Drinks included</span>
                      <input
                        type="hidden"
                        name="drinksIncluded"
                        value={drinksIncludedState ? 'included' : ''}
                      />
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={drinksIncludedState}
                          onChange={(event) => {
                            setDrinksIncludedState(event.target.checked);
                            markDirty();
                          }}
                        />
                        <span>Drinks are included</span>
                      </label>
                    </div>
                    <div className="field field-span-full">
                      <span className="field-label">Dietary restrictions</span>
                      <label className="studio-checkbox">
                        <input
                          type="checkbox"
                          checked={showDietaryRestrictionsState}
                          onChange={(event) => {
                            setShowDietaryRestrictionsState(event.target.checked);
                            markDirty();
                          }}
                        />
                        <span>Show dietary restrictions</span>
                      </label>
                    </div>
                    {!showDietaryRestrictionsState ? (
                      <input type="hidden" name="dietaryRestrictions" value="" />
                    ) : (
                      <TaxonomyMultiSelect
                        name="dietaryRestrictions"
                        label="Dietary restrictions supported"
                        options={GYG_DIETARY_RESTRICTIONS}
                        defaultValue={joinLines(asStringList(inclusions?.dietaryRestrictions))}
                        hint="Select supported dietary restrictions from controlled values."
                        maxItems={13}
                        onChange={markDirty}
                      />
                    )}
                  </>
                )}
              </div>
              <label className="field">
                <span>Excludes</span>
                <textarea name="excludes" rows={4} defaultValue={joinLines(studio.excludes)} />
              </label>
            </div>
          </section>

          {/* Itinerary */}
          <section
            id="tour-itinerary"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'locations' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Locations</h3>
              <StatusBadge tone={sectionStatus.locations}>{sectionStatus.locations}</StatusBadge>
            </div>
            <p>Set the storefront geography first, then attach a clear meeting or pickup plan.</p>
            <div className="studio-balanced-grid studio-balanced-grid-locations studio-readable-stack">
              <div className="field-group studio-section-card">
                <div className="studio-section-card-head">
                  <div>
                    <h4>Storefront geography</h4>
                    <p>
                      Anchor the tour to the destination and primary city shown across admin and
                      storefront views.
                    </p>
                  </div>
                </div>
                <div className="studio-form-grid studio-form-grid-compact studio-readable-fields">
                  <label className="field">
                    <span>Destination</span>
                    <select name="destinationId" defaultValue={studio.destinationId ?? ''}>
                      <option value="">Select destination</option>
                      {studio.destinations.map((destination) => (
                        <option key={destination.id} value={destination.id}>
                          {destination.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>Primary location</span>
                    <select name="locationId" defaultValue={studio.locationId ?? ''}>
                      <option value="">Select location</option>
                      {studio.locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.name}
                          {location.country ? ` (${location.country})` : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
              <div className="field-group studio-section-card">
                <div className="studio-section-card-head">
                  <div>
                    <h4>Meeting & pickup</h4>
                    <p>
                      Describe the guest handoff clearly, and use map pins for public meeting
                      points.
                    </p>
                  </div>
                  <span className="studio-inline-pill">
                    {meetingPointRows.length} point{meetingPointRows.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="studio-form-grid studio-form-grid-compact studio-readable-fields">
                  <label className="field">
                    <span>Meeting type</span>
                    <select
                      name="meetingType"
                      value={meetingTypeValue}
                      onChange={(event) => {
                        setMeetingTypeValue(normalizeTourMeetingType(event.target.value));
                        markDirty();
                      }}
                    >
                      <option value="MEET_AT_POINT">Meet at point</option>
                      <option value="PICKUP_ONLY">Pickup only</option>
                      <option value="MEET_OR_PICKUP">Meet or pickup</option>
                    </select>
                  </label>
                  <label className="field">
                    <span>Pickup starts</span>
                    <div className="studio-inline-input-row studio-inline-input-row-vertical">
                      <input
                        type="number"
                        min="0"
                        name="pickupStartValue"
                        value={pickupStartValueState}
                        onChange={(event) => {
                          setPickupStartValueState(event.target.value);
                          markDirty();
                        }}
                        placeholder="30"
                      />
                      <select
                        name="pickupStartUnit"
                        value={pickupStartUnitState}
                        onChange={(event) => {
                          setPickupStartUnitState(
                            event.target.value === 'hours' ? 'hours' : 'minutes'
                          );
                          markDirty();
                        }}
                      >
                        <option value="minutes">Minutes before</option>
                        <option value="hours">Hours before</option>
                      </select>
                    </div>
                  </label>
                  <label className="field field-span-full">
                    <span>Meeting and pickup details</span>
                    <textarea
                      name="pickupDetails"
                      rows={4}
                      value={pickupDetailsValue}
                      onChange={(event) => {
                        setPickupDetailsValue(event.target.value);
                        markDirty();
                      }}
                      placeholder="Explain pickup areas, arrival timing, and how guests should find the host."
                    />
                  </label>
                  <label className="field field-span-full">
                    <span>Specific pickup locations</span>
                    <textarea
                      name="pickupSpecificLocs"
                      rows={3}
                      value={pickupSpecificLocationsValue}
                      onChange={(event) => {
                        setPickupSpecificLocationsValue(event.target.value);
                        markDirty();
                      }}
                      placeholder="One hotel area or pickup note per line"
                    />
                  </label>
                  <div className="meeting-point-primary field-span-full">
                    <div className="meeting-point-primary-head">
                      <div>
                        <span className="field-label">Meeting and pickup point</span>
                        <p>
                          Use Google Maps to choose the main guest handoff location for this tour.
                        </p>
                      </div>
                      <div className="meeting-point-primary-actions">
                        <button
                          type="button"
                          className="control-secondary-link"
                          onClick={() => handleOpenMeetingPointMap(primaryMeetingPoint?.id)}
                        >
                          {primaryMeetingPoint ? 'Update on map' : 'Select on map'}
                        </button>
                        {primaryMeetingPoint ? (
                          <button
                            type="button"
                            className="meeting-point-card-delete"
                            onClick={() => handleRemoveMeetingPoint(primaryMeetingPoint.id)}
                          >
                            Clear point
                          </button>
                        ) : null}
                      </div>
                    </div>
                    {primaryMeetingPoint ? (
                      <div className="meeting-point-primary-summary">
                        <strong>{primaryMeetingPoint.address}</strong>
                        <span>
                          {primaryMeetingPoint.lat && primaryMeetingPoint.lng
                            ? `${primaryMeetingPoint.lat}, ${primaryMeetingPoint.lng}`
                            : 'Awaiting precise coordinates'}
                        </span>
                        {primaryMeetingPoint.instructions ? (
                          <p>{primaryMeetingPoint.instructions}</p>
                        ) : (
                          <p>
                            Add guest-facing directions below if guests need extra wayfinding help.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="meeting-point-primary-empty">
                        No meeting point selected yet. Search Google Maps or click on the map to pin
                        the handoff location.
                      </div>
                    )}
                  </div>
                  <div className="studio-toggle-grid studio-toggle-grid-readable field-span-full">
                    <label className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="pickupGeneralAreas"
                        checked={pickupGeneralAreasState}
                        onChange={(event) => {
                          setPickupGeneralAreasState(event.target.checked);
                          markDirty();
                        }}
                      />
                      <span>Pickup across general areas</span>
                    </label>
                    <label className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="allowCustomPickup"
                        checked={allowCustomPickupState}
                        onChange={(event) => {
                          setAllowCustomPickupState(event.target.checked);
                          markDirty();
                        }}
                      />
                      <span>Allow custom pickup requests</span>
                    </label>
                    <label className="studio-checkbox">
                      <input
                        type="checkbox"
                        name="endAtMeetingPoint"
                        checked={endAtMeetingPointState}
                        onChange={(event) => {
                          setEndAtMeetingPointState(event.target.checked);
                          markDirty();
                        }}
                      />
                      <span>End at meeting point</span>
                    </label>
                  </div>
                </div>
              </div>
              <div className="field-group studio-section-card field-span-full">
                <input type="hidden" name="meetingPoints" value={meetingPointsValue} />
                <div className="studio-section-card-head">
                  <div>
                    <h4>Additional meeting points</h4>
                    <p>
                      Add backup or alternative public handoff locations from Google Maps when one
                      meeting point is not enough.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="control-secondary-link"
                    onClick={() => handleOpenMeetingPointMap()}
                  >
                    Add another point
                  </button>
                </div>
                {additionalMeetingPoints.length === 0 ? (
                  <div className="meeting-points-empty">
                    No additional meeting points added yet.
                  </div>
                ) : (
                  <div className="meeting-point-cards">
                    {additionalMeetingPoints.map((point, index) => (
                      <div key={point.id} className="meeting-point-card">
                        <span className="meeting-point-card-num">{index + 2}</span>
                        <div className="meeting-point-card-fields">
                          <label className="field field-span-full">
                            <span>Address</span>
                            <input
                              type="text"
                              value={point.address}
                              onChange={(event) =>
                                updateMeetingPointRow(point.id, { address: event.target.value })
                              }
                            />
                          </label>
                          <label className="field field-span-full">
                            <span>Guest instructions</span>
                            <textarea
                              rows={3}
                              value={point.instructions}
                              onChange={(event) =>
                                updateMeetingPointRow(point.id, {
                                  instructions: event.target.value,
                                })
                              }
                              placeholder="Explain where guests should wait and how to spot the host."
                            />
                          </label>
                          <div className="meeting-point-card-status">
                            <span>Coordinates</span>
                            <strong>
                              {point.lat && point.lng
                                ? `${point.lat}, ${point.lng}`
                                : 'Pending map pin'}
                            </strong>
                          </div>
                        </div>
                        <div className="meeting-point-card-actions">
                          <button
                            type="button"
                            className="control-secondary-link"
                            onClick={() => handleOpenMeetingPointMap(point.id)}
                          >
                            Update on map
                          </button>
                          <button
                            type="button"
                            className="meeting-point-card-delete"
                            onClick={() => handleRemoveMeetingPoint(point.id)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {meetingMapEditor ? (
                  <div className="meeting-point-map-panel">
                    <div className="meeting-point-map-head">
                      <div>
                        <strong>
                          {meetingMapEditor.mode === 'create'
                            ? 'Add meeting point from map'
                            : 'Update meeting point location'}
                        </strong>
                        <p>
                          Search for the place or click directly on the map. The selected address
                          will fill the active meeting point.
                        </p>
                      </div>
                      <div className="meeting-point-map-actions">
                        <button
                          type="button"
                          className="control-secondary-link"
                          onClick={() => setMeetingMapEditor(null)}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="control-primary-link"
                          onClick={handleApplyMeetingPointMap}
                        >
                          {meetingMapEditor.mode === 'create' ? 'Add point' : 'Apply map update'}
                        </button>
                      </div>
                    </div>
                    <GoogleMapsPicker
                      lat={meetingMapEditor.location.lat}
                      lng={meetingMapEditor.location.lng}
                      address={meetingMapEditor.location.address}
                      onLocationChange={handleMeetingMapLocationChange}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section
            id="tour-itinerary-step"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'itinerary' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Itinerary</h3>
              <StatusBadge tone={sectionStatus.itinerary}>{sectionStatus.itinerary}</StatusBadge>
            </div>
            <p>
              Build the route, stops, and supporting guest-facing notes as a dedicated itinerary
              step.
            </p>
            <div className="itinerary-stop-adder">
              {!addStopOpen ? (
                <button
                  type="button"
                  className="control-secondary-link"
                  onClick={() => setAddStopOpen(true)}
                >
                  + Add stop
                </button>
              ) : (
                <div className="itinerary-stop-adder-panel">
                  <div className="itinerary-stop-adder-head">
                    <strong>Find a location</strong>
                    <button
                      type="button"
                      className="ts-dialog-close"
                      aria-label="Cancel adding stop"
                      onClick={handleCancelAddStop}
                    >
                      ×
                    </button>
                  </div>
                  <GoogleMapsPicker
                    lat={pendingStopLocation?.lat ?? ''}
                    lng={pendingStopLocation?.lng ?? ''}
                    address={pendingStopLocation?.address ?? ''}
                    onLocationChange={handleItineraryLocationPicked}
                  />
                  {pendingStopLocation && (
                    <div className="itinerary-stop-adder-confirm">
                      <label className="field">
                        <span>Stop title</span>
                        <input
                          type="text"
                          value={pendingStopTitle}
                          onChange={(e) => setPendingStopTitle(e.target.value)}
                          placeholder="Edit stop title..."
                        />
                      </label>
                      <div className="itinerary-stop-adder-actions">
                        <button
                          type="button"
                          className="control-secondary-link"
                          onClick={handleCancelAddStop}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="control-primary-link"
                          onClick={handleConfirmAddStop}
                          disabled={!pendingStopTitle.trim() && !pendingStopLocation.address}
                        >
                          Add to itinerary
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <InlineRepeaterTable
              name="itineraryEntries"
              label="Itinerary"
              columns={itineraryColumns}
              value={itineraryRows}
              emptyMessage="No itinerary stops configured."
              hint="Step-by-step route and activity breakdown."
              onChange={(rows) => {
                setItineraryRows(rows);
                markDirty();
              }}
            />

            <InlineRepeaterTable
              name="faqEntries"
              label="Location notes"
              columns={faqColumns}
              value={faqRows}
              addLabel="Add FAQ"
              emptyMessage="No FAQ entries configured."
              hint="Frequently asked questions shown on the tour detail page."
              onChange={(rows) => {
                setFaqRows(rows);
                markDirty();
              }}
            />
          </section>
          {/* -- Important info --------------------------------------------------- */}
          <section
            id="tour-important-info"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'extra-information' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Extra information</h3>
              <StatusBadge tone={sectionStatus['extra-information']}>
                {sectionStatus['extra-information']}
              </StatusBadge>
            </div>
            <p>
              Capture guest-facing restrictions, support notes, and operational expectations before
              booking.
            </p>
            <div className="extra-info-stack">
              <div className="extra-info-panel">
                <TaxonomyMultiSelect
                  name="notSuitableFor"
                  label="Who is this activity not suitable for? (optional)"
                  options={GYG_NOT_SUITABLE_FOR}
                  defaultValue={joinLines(asStringList(importantDetails?.notSuitableFor))}
                  hint="Add the types of travelers who should not join this activity, like under 18s or pregnant women. This information appears on the activity details page."
                  maxItems={64}
                  placeholder="Search for items"
                  onChange={markDirty}
                />
              </div>
              <div className="extra-info-panel">
                <TaxonomyMultiSelect
                  name="notAllowed"
                  label="What's not allowed? (optional)"
                  options={GYG_NOT_ALLOWED}
                  defaultValue={joinLines(asStringList(importantDetails?.notAllowed))}
                  hint="List any object, clothing, or action that's not allowed on your activity, such as sleeveless shirts. This information appears on the activity details page and voucher."
                  maxItems={64}
                  placeholder="Search for items"
                  onChange={markDirty}
                />
              </div>
              <div className="extra-info-panel">
                <div className="field field-span-full">
                  <span>What is the pet policy? (optional)</span>
                  <span className="field-hint">
                    Add any additional information about certain pet policies, including
                    restrictions.
                  </span>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      checked={petFriendlyState}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setPetFriendlyState(checked);
                        if (!checked) {
                          setPetPolicyValue('');
                        }
                        markDirty();
                      }}
                    />
                    <span>Pet-friendly</span>
                  </label>
                  {petFriendlyState ? (
                    <>
                      <textarea
                        name="petPolicy"
                        rows={4}
                        value={petPolicyValue}
                        onChange={(event) => {
                          setPetPolicyValue(event.target.value);
                          markDirty();
                        }}
                        placeholder="Please insert your text in English"
                        maxLength={1000}
                      />
                      <span className="field-hint extra-info-counter">
                        {petPolicyValue.length} / 1000
                      </span>
                    </>
                  ) : (
                    <input type="hidden" name="petPolicy" value="" />
                  )}
                </div>
              </div>
              <div className="extra-info-panel">
                <TaxonomyMultiSelect
                  name="whatToBring"
                  label="What mandatory items must the customer bring with them? (optional)"
                  options={GYG_MUST_BRING}
                  defaultValue={joinLines(asStringList(importantDetails?.whatToBring))}
                  hint="Such as a towel for a boat tour, or comfortable shoes for a hike. This information appears on the activity details page and voucher."
                  maxItems={64}
                  placeholder="Search for items"
                  onChange={markDirty}
                />
              </div>
              <div className="extra-info-panel">
                <label className="field field-span-full">
                  <span>Know before you go (optional)</span>
                  <span className="field-hint">
                    Add anything else that customers should know before making a booking. If you
                    need something from the customer after booking, this should go on the voucher
                    instead.
                  </span>
                  <textarea
                    name="knowBeforeYouGo"
                    rows={4}
                    value={knowBeforeYouGoValue}
                    onChange={(event) => {
                      setKnowBeforeYouGoValue(event.target.value);
                      markDirty();
                    }}
                    placeholder="Please insert your text in English"
                    maxLength={1000}
                  />
                  <span className="field-hint extra-info-counter">
                    {knowBeforeYouGoValue.length} / 1000
                  </span>
                </label>
              </div>
              <div className="extra-info-panel">
                <div className="studio-form-grid extra-info-contact-grid">
                  <label className="field field-span-full">
                    <span>How can customers contact you in case of an emergency? (optional)</span>
                    <span className="field-hint">This information appears on the voucher.</span>
                  </label>
                  <input
                    type="hidden"
                    name="emergencyContact"
                    value={
                      emergencyContactDetail.trim()
                        ? `${emergencyContactCode} ${emergencyContactDetail.trim()}`
                        : ''
                    }
                  />
                  <label className="field">
                    <span className="sr-only">Country code</span>
                    <select
                      value={emergencyContactCode}
                      onChange={(event) => {
                        setEmergencyContactCode(event.target.value);
                        markDirty();
                      }}
                    >
                      <option value="+90">+90</option>
                      <option value="+44">+44</option>
                      <option value="+1">+1</option>
                      <option value="+49">+49</option>
                      <option value="+33">+33</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="sr-only">Contact details</span>
                    <input
                      type="text"
                      value={emergencyContactDetail}
                      onChange={(event) => {
                        setEmergencyContactDetail(event.target.value);
                        markDirty();
                      }}
                      placeholder="Phone number"
                      maxLength={35}
                    />
                    <span className="field-hint extra-info-counter">
                      {emergencyContactDetail.length} / 35
                    </span>
                  </label>
                </div>
              </div>
              <div className="extra-info-panel">
                <label className="field field-span-full">
                  <span>What information needs to appear on the voucher? (optional)</span>
                  <span className="field-hint">
                    Provide any other logistical information that hasn&apos;t been covered
                    elsewhere. Customers will only see it after making a booking.
                  </span>
                  <textarea
                    name="voucherNotes"
                    rows={4}
                    value={voucherNotesValue}
                    onChange={(event) => {
                      setVoucherNotesValue(event.target.value);
                      markDirty();
                    }}
                    placeholder="Please insert your text in English"
                    maxLength={1000}
                  />
                  <span className="field-hint extra-info-counter">
                    {voucherNotesValue.length} / 1000
                  </span>
                </label>
              </div>
              <input type="hidden" name="importantInfo" value={joinLines(studio.importantInfo)} />
              <input
                type="hidden"
                name="accessibilityNotes"
                value={joinLines(asStringList(importantDetails?.accessibilityNotes))}
              />
              <input
                type="hidden"
                name="ageRestrictions"
                value={joinLines(asStringList(importantDetails?.ageRestrictions))}
              />
              <input
                type="hidden"
                name="weatherNotes"
                value={joinLines(asStringList(importantDetails?.weatherNotes))}
              />
            </div>
          </section>

          {/* -- SEO & Merchandising ---------------------------------------------- */}
          <section
            id="tour-merchandising-seo"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'keywords' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Keywords</h3>
              <StatusBadge tone={sectionStatus.keywords}>{sectionStatus.keywords}</StatusBadge>
            </div>
            <p>
              Define search and merchandising tags first, then support them with homepage and SEO
              metadata.
            </p>
            <div className="studio-form-grid">
              <TaxonomyMultiSelect
                name="keywordTags"
                label="Keyword tags"
                options={GYG_KEYWORD_TAXONOMY}
                defaultValue={joinLines(asStringList(asRecord(tourContent?.taxonomy)?.tags))}
                hint="Search, select, or type a custom keyword tag."
                maxItems={32}
                allowFreeEntry
                onChange={markDirty}
              />
              <TaxonomyMultiSelect
                name="audienceTags"
                label="Audience tags"
                options={GYG_AUDIENCE_TAGS}
                defaultValue={joinLines(
                  asStringList(asRecord(tourContent?.taxonomy)?.audienceTags)
                )}
                hint="Use controlled audience descriptors."
                maxItems={12}
                onChange={markDirty}
              />
              <TaxonomyMultiSelect
                name="travelStyleTags"
                label="Travel style tags"
                options={GYG_TRAVEL_STYLE_TAGS}
                defaultValue={joinLines(
                  asStringList(asRecord(tourContent?.taxonomy)?.travelStyleTags)
                )}
                hint="Use controlled activity style descriptors."
                maxItems={12}
                onChange={markDirty}
              />
              <TaxonomyMultiSelect
                name="seasonalityTags"
                label="Seasonality tags"
                options={GYG_SEASONALITY_TAGS}
                defaultValue={joinLines(
                  asStringList(asRecord(tourContent?.taxonomy)?.seasonalityTags)
                )}
                hint="Use controlled seasonality descriptors."
                maxItems={10}
                onChange={markDirty}
              />
            </div>
            <div className="studio-guided-section-head" style={{ marginTop: 20 }}>
              <h4>Support metadata</h4>
            </div>
            <div className="studio-form-grid">
              <label className="field">
                <span>Homepage feature eligibility</span>
                <select
                  name="isFeatured"
                  defaultValue={studio.isFeatured ? 'true' : 'false'}
                  onChange={(e) => {
                    setIsFeaturedState(e.target.value === 'true');
                    markDirty();
                  }}
                >
                  <option value="false">Not featured</option>
                  <option value="true">Featured</option>
                </select>
              </label>
              {isFeaturedState && (
                <label className="field">
                  <span>Priority rank</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    name="merchPriority"
                    defaultValue={asString(admin?.merchPriority)}
                  />
                </label>
              )}
              {isFeaturedState && (
                <label className="field">
                  <span>Listing posture</span>
                  <select
                    name="listingPosture"
                    defaultValue={asString(admin?.listingPosture) ?? 'standard'}
                  >
                    {LISTING_POSTURE_PRESETS.map((posture) => (
                      <option key={posture} value={posture}>
                        {LISTING_POSTURE_LABELS[posture]}
                      </option>
                    ))}
                  </select>
                  <span className="field-hint">
                    Controls where and how this tour appears on the storefront.
                  </span>
                </label>
              )}
              <label className="field">
                <span>Primary badge</span>
                <input
                  type="text"
                  name="badge"
                  defaultValue={studio.badge ?? ''}
                  list="badge-presets"
                  placeholder="Select or type a badge"
                />
                <datalist id="badge-presets">
                  {BADGE_PRESETS.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </label>
              <label className="field">
                <span>Secondary tag</span>
                <input
                  type="text"
                  name="customTag"
                  defaultValue={studio.customTag ?? ''}
                  list="tag-presets"
                  placeholder="Select or type a tag"
                />
                <datalist id="tag-presets">
                  {TAG_PRESETS.map((t) => (
                    <option key={t} value={t} />
                  ))}
                </datalist>
              </label>
              <label className="field field-span-full">
                <span>Meta title</span>
                <input
                  type="text"
                  name="metaTitle"
                  defaultValue={asString(seo?.metaTitle)}
                  placeholder="Title used by search engines"
                />
              </label>
              <label className="field field-span-full">
                <span>Meta description</span>
                <textarea
                  name="metaDescription"
                  rows={3}
                  defaultValue={asString(seo?.metaDescription)}
                  placeholder="Description used by search engines"
                />
              </label>
              <label className="field field-span-full">
                <span>SEO search snippet</span>
                <textarea
                  name="searchSnippet"
                  rows={3}
                  defaultValue={asString(seo?.searchSnippet)}
                  placeholder="Custom snippet shown in search engine results."
                />
              </label>
            </div>

            {isFeaturedState && (
              <>
                <div className="studio-preset-section">
                  <input type="hidden" name="marketingBadges" value={marketingBadgesValue} />
                  <span className="studio-preset-label">Marketing badges</span>
                  <span className="field-hint">Select from standard badges.</span>
                  <div className="studio-preset-grid">
                    {MARKETING_BADGE_PRESETS.map((preset) => (
                      <label key={preset} className="studio-preset-chip">
                        <input
                          type="checkbox"
                          checked={selectedMarketingBadges.has(preset)}
                          onChange={(e) => {
                            const next = new Set(selectedMarketingBadges);
                            if (e.target.checked) next.add(preset);
                            else next.delete(preset);
                            setSelectedMarketingBadges(next);
                            markDirty();
                          }}
                        />
                        <span>{preset}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="studio-preset-section">
                  <input type="hidden" name="trustLabels" value={trustLabelsValue} />
                  <span className="studio-preset-label">Trust labels</span>
                  <span className="field-hint">
                    Select trust signals shown near the booking button.
                  </span>
                  <div className="studio-preset-grid">
                    {TRUST_LABEL_PRESETS.map((preset) => (
                      <label key={preset} className="studio-preset-chip">
                        <input
                          type="checkbox"
                          checked={selectedTrustLabels.has(preset)}
                          onChange={(e) => {
                            const next = new Set(selectedTrustLabels);
                            if (e.target.checked) next.add(preset);
                            else next.delete(preset);
                            setSelectedTrustLabels(next);
                            markDirty();
                          }}
                        />
                        <span>{preset}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="studio-checkbox-grid">
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="likelyToSellOut"
                      defaultChecked={asBoolean(summary?.likelyToSellOut)}
                    />
                    <span>Likely to sell out</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="bestSeller"
                      defaultChecked={asBoolean(summary?.bestSeller)}
                    />
                    <span>Best seller</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="topRated"
                      defaultChecked={asBoolean(summary?.topRated)}
                    />
                    <span>Top rated</span>
                  </label>
                  <label className="studio-checkbox">
                    <input
                      type="checkbox"
                      name="officialGuide"
                      defaultChecked={asBoolean(summary?.officialGuide)}
                    />
                    <span>Official guide</span>
                  </label>
                </div>
              </>
            )}
          </section>

          {/* -- Options Overview ------------------------------------------ */}
          <section
            id="tour-options-overview"
            className="studio-guided-section"
            data-collapsed={currentSection !== 'options' ? 'true' : 'false'}
          >
            <div className="studio-guided-section-head">
              <h3>Options</h3>
              <StatusBadge tone={sectionStatus.options}>{sectionStatus.options}</StatusBadge>
            </div>
            <p>
              Finish sellable setup in the primary 4-step option wizard. This product step gives a
              compact status overview and opens each option in its full-page flow.
            </p>
            <div className="studio-fact-grid">
              <div>
                <span>Lowest active option price</span>
                <strong>{studio.fromPriceSummary}</strong>
              </div>
              <div>
                <span>Active option count</span>
                <strong>{studio.activeOptionsCount}</strong>
              </div>
              <div>
                <span>Aggregated languages</span>
                <strong>{studio.aggregatedLanguageSummary}</strong>
              </div>
              <div>
                <span>Aggregated logistics</span>
                <strong>{studio.aggregatedLogisticsSummary}</strong>
              </div>
              <div>
                <span>Aggregated cancellation</span>
                <strong>{studio.aggregatedCancellationSummary}</strong>
              </div>
              <div>
                <span>Default option</span>
                <strong>{defaultOption?.title ?? 'Missing'}</strong>
              </div>
            </div>
            {studio.options.length > 0 ? (
              <div className="studio-whats-left">
                <ul className="studio-whats-left-list">
                  {studio.options.map((option) => (
                    <li
                      key={option.id}
                      className="studio-whats-left-item"
                      data-done={option.state === 'ready' ? 'true' : 'false'}
                    >
                      <span className="studio-whats-left-label">{option.title}</span>
                      <span className="studio-whats-left-detail">
                        {[
                          `Status: ${option.status}`,
                          option.isDefault ? 'Default' : null,
                          option.isPopular ? 'Popular' : null,
                          option.priceLabel,
                          `Pricing basis: ${option.pricingType.replaceAll('_', ' ').toLowerCase()}`,
                          option.scheduleSummary,
                          option.timeSlots.length > 0
                            ? `${option.timeSlots.length} time slot${option.timeSlots.length === 1 ? '' : 's'}`
                            : 'No time slots configured',
                          option.cancellationSummary,
                          option.languageSummary,
                          option.meetingSummary,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <button
                        type="button"
                        className="studio-whats-left-fix"
                        onClick={() => onOpenOptions?.(option.id)}
                      >
                        Edit option →
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="field-hint">
                No options configured yet. Create the first option before continuing.
              </p>
            )}
            <div className="stack-row" style={{ marginTop: 12 }}>
              <button
                type="button"
                className="control-secondary-link"
                disabled={!onOpenOptions}
                onClick={() => onOpenOptions?.()}
              >
                Create option
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* P1-02: Sticky bar contains ONLY the save action - back link is in the header */}
      {isDirty ? (
        <UnsavedChangesBar message="You have unsaved tour changes. Save before leaving this editor." />
      ) : null}
      <div
        className={`sticky-action-bar sticky-action-bar-save-only${dialogMode ? 'ts-dialog-sticky-bar' : ''}`}
      >
        <div>
          <strong>{nextSection ? 'Save this step' : 'Finish product setup'}</strong>
          <span>
            {currentSection ? `Current step: ${currentSection.replaceAll('-', ' ')}` : ''}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          <StudioSubmitButton
            idleLabel="Save and exit"
            pendingLabel="Saving..."
            className="control-secondary-link"
            onClick={() => {
              if (saveIntentInputRef.current) saveIntentInputRef.current.value = 'exit';
            }}
          />
          {nextSection ? (
            <StudioSubmitButton
              idleLabel="Save and continue"
              pendingLabel="Saving..."
              onClick={(event) => {
                if (saveIntentInputRef.current)
                  saveIntentInputRef.current.value = `continue:${nextSection}`;
                if (canContinueFromSection(currentSection)) return;
                event.preventDefault();
              }}
            />
          ) : (
            <StudioSubmitButton
              idleLabel="Save product"
              pendingLabel="Saving..."
              onClick={() => {
                if (saveIntentInputRef.current) saveIntentInputRef.current.value = 'stay';
              }}
            />
          )}
        </div>
      </div>
    </form>
  );
}
