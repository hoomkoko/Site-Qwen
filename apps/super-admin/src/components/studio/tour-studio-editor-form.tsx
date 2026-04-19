'use client';

import Link from 'next/link';
import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  createTourStudioAction,
  type StudioMutationState,
  updateTourStudioAction,
  bulkBlockDatesAction,
  bulkUnblockDatesAction,
  bulkAdjustCapacityAction,
  cloneScheduleAction,
} from '@/app/(protected)/tours/actions';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  PublishReadinessPanel,
  UnsavedChangesBar,
  ValidationSummaryPanel,
} from '@/components/workspace/control-plane-primitives';
import { InlineRepeaterTable, type RowData } from '@/components/workspace/inline-repeater-table';
import { LanguageCoverageMatrix } from '@/components/workspace/language-selector';
import {
  MediaPickerField,
  MediaPickerMultiField,
  type MediaPickerAsset,
} from '@/components/workspace/media-picker-field';
import { GoogleMapsPicker } from '@/components/workspace/google-maps-picker';
import { TagChipInput } from '@/components/workspace/tag-chip-input';
import { useToast } from '@/components/workspace/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import { deriveOptionConsistencyIssues } from '@/lib/option-consistency-checks';
import type { SuperAdminTourStudio, TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import {
  BADGE_PRESETS,
  TAG_PRESETS,
  MARKETING_BADGE_PRESETS,
  TRUST_LABEL_PRESETS,
  CANCELLATION_LABEL_PRESETS,
  TICKET_TYPE_PRESETS,
  CONFIRMATION_LABEL_PRESETS,
  PICKUP_LABEL_PRESETS,
  ACCESSIBILITY_LABEL_PRESETS,
  LISTING_POSTURE_PRESETS,
  LISTING_POSTURE_LABELS,
  isKnownMarketingBadge,
  isKnownTrustLabel,
} from '@/lib/merchandising-taxonomy';

import { GuardedBackLink } from './guarded-back-link';
import { AvailabilityOperationsPanel } from './availability-operations-panel';
import { StudioSubmitButton } from './studio-submit-button';
import { getTourStudioSectionCompletion } from './tour-studio-completion';
import {
  asBoolean,
  asRecord,
  asRecordArray,
  asString,
  asStringList,
  createRowId,
  issues,
  joinLines,
} from './studio-data-helpers';
import {
  DEFAULT_TOUR_STUDIO_SECTION,
  TOUR_STUDIO_SECTIONS,
  type TourStudioSection,
} from './tour-studio-sections';
import { getTourStudioOwnership } from './tour-studio-ownership';

const initialState: StudioMutationState = { status: 'idle', message: '' };

// ─── Data helpers (unchanged from original) ───────────────────────────────────

function joinSupportedLangs(value: unknown, key: 'inPerson' | 'audio' | 'written') {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
        .filter((item) => item[key] === true)
        .map((item) => asString(item.language))
        .filter(Boolean)
        .join('\n')
    : '';
}

function toDateValue(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}

// ─── Serialisers for InlineRepeaterTable initial values ──────────────────────

// ─── RowData parse helpers for InlineRepeaterTable ───────────────────────────

function parseQuestionRows(questions: SuperAdminTourStudio['bookingQuestions']): RowData[] {
  return questions.map((q, i) => ({
    id: createRowId('question', i),
    question: q.question,
    required: q.required ? 'required' : 'optional',
  }));
}

function parseAddonRows(addons: SuperAdminTourStudio['addons']): RowData[] {
  return addons.map((addon, i) => ({
    id: addon.id ?? createRowId('addon', i),
    label: addon.label,
    price: addon.price,
    perPerson: addon.perPerson ? 'per-person' : 'one-time',
  }));
}

function parseMeetingPointRows(value: unknown): RowData[] {
  return asRecordArray(value).map((record, i) => ({
    id: createRowId('meeting', i),
    address: asString(record.address),
    instructions: asString(record.instructions),
    lat: asString(record.lat),
    lng: asString(record.lng),
  }));
}

function parseItineraryRows(value: SuperAdminTourStudio['itineraryDraft']): RowData[] {
  return value.map((item, i) => ({
    id: createRowId('itinerary', i),
    title: asString(item.title),
    description: asString(item.description),
    duration: asString(item.duration),
    type: asString(item.type),
    lat: asString(item.lat),
    lng: asString(item.lng),
  }));
}

function parseFaqRows(value: unknown): RowData[] {
  return asRecordArray(value).map((record, i) => ({
    id: createRowId('faq', i),
    question: asString(record.question),
    answer: asString(record.answer),
  }));
}

// ─── Column definitions for InlineRepeaterTable ──────────────────────────────

const bookingQuestionColumns = [
  {
    key: 'question',
    label: 'Question',
    type: 'text' as const,
    placeholder: 'e.g. Any dietary requirements?',
  },
  {
    key: 'required',
    label: 'Required?',
    type: 'select' as const,
    options: [
      { value: 'required', label: 'Required' },
      { value: 'optional', label: 'Optional' },
    ],
    width: '120px',
  },
];

const addonColumns = [
  { key: 'label', label: 'Label', type: 'text' as const, placeholder: 'e.g. Audio guide' },
  { key: 'price', label: 'Price', type: 'number' as const, width: '100px' },
  {
    key: 'perPerson',
    label: 'Mode',
    type: 'select' as const,
    options: [
      { value: 'per-person', label: 'Per person' },
      { value: 'one-time', label: 'One-time' },
    ],
    width: '120px',
  },
];

const meetingPointColumns = [
  { key: 'address', label: 'Address', type: 'text' as const, placeholder: 'e.g. 12 Rue de Rivoli' },
  {
    key: 'instructions',
    label: 'Instructions',
    type: 'text' as const,
    placeholder: 'Look for the guide with a red flag',
  },
  { key: 'lat', label: 'Lat', type: 'number' as const, width: '100px' },
  { key: 'lng', label: 'Lng', type: 'number' as const, width: '100px' },
];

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

// ─── Section definitions ──────────────────────────────────────────────────────

function toCanonicalTourStudioSection(section: TourStudioSection | undefined): TourStudioSection {
  return section ?? DEFAULT_TOUR_STUDIO_SECTION;
}

// ─── Content scoring ──────────────────────────────────────────────────────────

function computeContentScore(studio: SuperAdminTourStudio): number {
  let score = 0;
  // Title (10)
  if (studio.tour.title && studio.tour.title.length >= 10) score += 10;
  // Description (15)
  if (studio.description && studio.description.length >= 100) score += 15;
  else if (studio.description && studio.description.length >= 30) score += 8;
  // Highlights (15)
  const hlCount = studio.highlights.length;
  if (hlCount >= 5) score += 15;
  else if (hlCount >= 3) score += 10;
  else score += hlCount * 3;
  // Includes (10)
  if (studio.includes.length >= 3) score += 10;
  else score += studio.includes.length * 3;
  // Excludes (5)
  if (studio.excludes.length >= 1) score += 5;
  // Hero image (10)
  if (studio.heroImage) score += 10;
  // Gallery (10)
  if (studio.gallery.length >= 3) score += 10;
  else score += studio.gallery.length * 3;
  // Itinerary (10)
  if (studio.itineraryDraft.length >= 2) score += 10;
  else if (studio.itineraryDraft.length >= 1) score += 5;
  // Meeting points (5)
  if (studio.meetingPointsCount >= 1) score += 5;
  // Options (10)
  if (studio.options.length >= 1) score += 10;
  return Math.min(score, 100);
}

function getDefaultOption(studio: SuperAdminTourStudio): TourStudioOptionCard | null {
  return studio.options.find((option) => option.isDefault) ?? studio.options[0] ?? null;
}

// ─── Tour Studio form ─────────────────────────────────────────────────────────

// ─── Main component ───────────────────────────────────────────────────────────

export function TourStudioEditorForm({
  studio,
  mediaAssets,
  initialSection,
  requestedSection,
  createRedirectIntent,
  createCta,
  dialogMode,
  showInternalHeader = true,
  showInternalSectionNav = true,
  onSectionChange,
  onDirtyChange,
  onOpenPreview,
  onOpenOptions,
  onSaveSuccess,
}: {
  studio: SuperAdminTourStudio;
  mediaAssets?: MediaPickerAsset[];
  initialSection?: TourStudioSection;
  requestedSection?: TourStudioSection;
  createRedirectIntent?: string;
  createCta?: {
    heading: string;
    idleLabel: string;
    pendingLabel: string;
  };
  dialogMode?: boolean;
  showInternalHeader?: boolean;
  showInternalSectionNav?: boolean;
  onSectionChange?: (section: TourStudioSection) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onOpenPreview?: () => void;
  onOpenOptions?: (optionId?: string) => void;
  onSaveSuccess?: () => void;
}) {
  const isCreate = !studio.tour.id;
  const [state, formAction] = useActionState(
    isCreate ? createTourStudioAction : updateTourStudioAction,
    initialState
  );
  const [activeSection, setActiveSection] = useState<TourStudioSection | null>(
    initialSection ?? DEFAULT_TOUR_STUDIO_SECTION
  );
  const currentSection: TourStudioSection | null = requestedSection
    ? toCanonicalTourStudioSection(requestedSection)
    : activeSection
      ? toCanonicalTourStudioSection(activeSection)
      : null;

  const handleToggleSection = useCallback(
    (sectionId: TourStudioSection) => {
      const next = currentSection === sectionId ? null : sectionId;
      setActiveSection(next);
      if (next) {
        onSectionChange?.(next);
        requestAnimationFrame(() => {
          const el = document.getElementById(`tour-${next}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    },
    [currentSection, onSectionChange]
  );

  const { isDirty, markDirty, markClean } = useUnsavedChanges();
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const toast = useToast();
  const optionConsistencyIssues = useMemo(
    () => deriveOptionConsistencyIssues(studio.options),
    [studio.options]
  );
  const prevStatus = useRef<string>('idle');

  // Fire toast on save result and mark form clean on success
  useEffect(() => {
    if (state.status !== prevStatus.current) {
      prevStatus.current = state.status;
      if (state.status === 'success') {
        toast.success(state.message || 'Tour saved.');
        markClean();
        onSaveSuccess?.();
      } else if (state.status === 'error') {
        toast.error(state.message || 'Save failed. Please try again.');
      }
    }
  }, [state.status, state.message, toast, markClean, onSaveSuccess]);

  useEffect(() => {
    if (currentSection) onSectionChange?.(currentSection);
  }, [currentSection, onSectionChange]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const tourContent = asRecord(studio.tourContent);
  const admin = asRecord(tourContent?.admin);
  const adminFlags = asRecord(admin?.flags);
  const taxonomy = asRecord(tourContent?.taxonomy);
  const media = asRecord(tourContent?.media);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const importantDetails = asRecord(tourContent?.important);
  const seo = asRecord(tourContent?.seo);
  const guideInfo = asRecord(studio.guideInfo);
  const supportedLangs = Array.isArray(guideInfo?.supportedLangs) ? guideInfo.supportedLangs : [];
  const meetingInfo = asRecord(studio.meetingInfo);

  // ── Controlled InlineRepeaterTable state ─────────────────────────────────
  const [bookingQuestionRows, setBookingQuestionRows] = useState<RowData[]>(() =>
    parseQuestionRows(studio.bookingQuestions)
  );
  const [addonRows, setAddonRows] = useState<RowData[]>(() => parseAddonRows(studio.addons));
  const [meetingPointRows, setMeetingPointRows] = useState<RowData[]>(() =>
    parseMeetingPointRows(meetingInfo?.meetingPoints)
  );
  const [itineraryRows, setItineraryRows] = useState<RowData[]>(() =>
    parseItineraryRows(studio.itineraryDraft)
  );
  const [faqRows, setFaqRows] = useState<RowData[]>(() => parseFaqRows(tourContent?.faqs));

  // ── Options drag and drop state ──────────────────────────────────────
  const [optionsList, setOptionsList] = useState<TourStudioOptionCard[]>(() => studio.options);
  // Use a ref so drop handler never reads stale closure state
  const draggingOptionIdRef = useRef<string | null>(null);
  const [draggingOptionId, setDraggingOptionId] = useState<string | null>(null);
  const [dragOverOptionId, setDragOverOptionId] = useState<string | null>(null);

  useEffect(() => {
    setOptionsList(studio.options);
  }, [studio.options]);

  function handleOptionDragStart(event: React.DragEvent, id: string) {
    draggingOptionIdRef.current = id;
    setDraggingOptionId(id);
    // Required for Firefox — DnD won't initiate without setData
    event.dataTransfer.setData('text/plain', id);
    event.dataTransfer.effectAllowed = 'move';
  }

  function handleOptionDragOver(event: React.DragEvent, id: string) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (id !== dragOverOptionId) setDragOverOptionId(id);
  }

  function handleOptionDrop(event: React.DragEvent, targetId: string) {
    event.preventDefault();
    const sourceId = draggingOptionIdRef.current;
    setDragOverOptionId(null);
    draggingOptionIdRef.current = null;
    setDraggingOptionId(null);
    if (sourceId && sourceId !== targetId) {
      setOptionsList((prev) => {
        const fromIndex = prev.findIndex((o) => o.id === sourceId);
        const toIndex = prev.findIndex((o) => o.id === targetId);
        if (fromIndex === -1 || toIndex === -1) return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
      markDirty();
    }
  }

  function handleOptionDragEnd() {
    draggingOptionIdRef.current = null;
    setDraggingOptionId(null);
    setDragOverOptionId(null);
  }

  // ── Conditional form behavior state ──────────────────────────────────────
  const [meetingTypeState, setMeetingTypeState] = useState<string>(
    () => asString(meetingInfo?.meetingType) ?? ''
  );
  const [customPickupState, setCustomPickupState] = useState<boolean>(
    () => asBoolean(meetingInfo?.customPickupToggle) ?? false
  );
  const [isFeaturedState, setIsFeaturedState] = useState<boolean>(() => studio.isFeatured);
  const [videoUrlState, setVideoUrlState] = useState<string>(studio.videoUrl ?? '');
  const [verticalVideoState, setVerticalVideoState] = useState<string>(studio.verticalVideo ?? '');
  const defaultOption = useMemo(() => getDefaultOption(studio), [studio]);

  const primaryMeetingPoint = useMemo(() => {
    const firstRow = meetingPointRows[0];
    return {
      address: asString(firstRow?.address) ?? '',
      lat: asString(firstRow?.lat) ?? '',
      lng: asString(firstRow?.lng) ?? '',
    };
  }, [meetingPointRows]);

  const handlePrimaryMeetingPointChange = useCallback(
    (location: { lat: string; lng: string; address: string }) => {
      setMeetingPointRows((rows) => {
        if (rows.length === 0) {
          return [
            {
              id: createRowId('meeting', 0),
              address: location.address,
              instructions: '',
              lat: location.lat,
              lng: location.lng,
            },
          ];
        }

        const [firstRow, ...restRows] = rows;
        return [
          {
            ...firstRow,
            address: location.address,
            lat: location.lat,
            lng: location.lng,
          },
          ...restRows,
        ];
      });
      markDirty();
    },
    [markDirty]
  );

  const [noEndDate, setNoEndDate] = useState(() => !studio.endDate);

  const [addStopOpen, setAddStopOpen] = useState(false);
  const [pendingStopLocation, setPendingStopLocation] = useState<{
    lat: string;
    lng: string;
    address: string;
  } | null>(null);
  const [pendingStopTitle, setPendingStopTitle] = useState('');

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

  // ── Controlled merchandising preset state ────────────────────────────────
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
  const ownership = useMemo(
    () => getTourStudioOwnership(currentSection ?? DEFAULT_TOUR_STUDIO_SECTION),
    [currentSection]
  );

  return (
    <form action={formAction} className="studio-form studio-guided-form" onChange={markDirty}>
      {!isCreate ? <input type="hidden" name="tourId" value={studio.tour.id} /> : null}
      {isCreate && createRedirectIntent ? (
        <input type="hidden" name="createRedirectIntent" value={createRedirectIntent} />
      ) : null}
      {showInternalHeader ? (
        <header className="studio-guided-form-header">
          <div>
            <span className="panel-kicker">Tour Studio</span>
            <h2>{isCreate ? 'Create draft tour' : 'Guided tour authoring'}</h2>
            <p className="field-hint">
              Work section-by-section, then publish only when blockers are clear.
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

      {showInternalSectionNav ? (
        <nav className="studio-section-nav-inline" aria-label="Tour sections">
          {TOUR_STUDIO_SECTIONS.map(([id, label]) => (
            <a
              key={id}
              href={`#tour-${id}`}
              className="studio-section-nav-link"
              data-active={currentSection === id ? 'true' : 'false'}
              onClick={(event) => {
                event.preventDefault();
                setActiveSection(id);
                onSectionChange?.(id);
                requestAnimationFrame(() => {
                  const el = document.getElementById(`tour-${id}`);
                  el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
              }}
            >
              <span>{label}</span>
              <StatusBadge tone={sectionStatus[id]}>{sectionStatus[id]}</StatusBadge>
            </a>
          ))}
        </nav>
      ) : null}
      <p className="field-hint">
        <strong>Ownership:</strong> {ownership.summary}
      </p>
      {/* ── Basics ─────────────────────────────────────────────────────────── */}
      <section
        id="tour-basics"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'basics' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Basics</h3>
          <StatusBadge tone={sectionStatus.basics}>{sectionStatus.basics}</StatusBadge>
        </div>
        <p>Define identity, lifecycle, and core metadata.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Public title</span>
            <input type="text" name="title" defaultValue={studio.tour.title} required />
          </label>
          <label className="field">
            <span>Internal title</span>
            <input type="text" name="internalTitle" defaultValue={asString(admin?.internalTitle)} />
          </label>
          <label className="field">
            <span>Status</span>
            <select name="status" defaultValue={studio.status}>
              <option value="draft">Draft</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <label className="field">
            <span>Slug</span>
            <input type="text" name="slug" defaultValue={studio.slug ?? ''} />
          </label>
          <label className="field">
            <span>Subtitle</span>
            <input type="text" name="subtitle" defaultValue={studio.subtitle ?? ''} />
          </label>
          <label className="field">
            <span>Reference code</span>
            <input type="text" name="referenceCode" defaultValue={asString(admin?.referenceCode)} />
          </label>
          <label className="field">
            <span>Duration label</span>
            <input type="text" name="durationText" defaultValue={studio.durationText ?? ''} />
          </label>
          <label className="field">
            <span>Duration hours</span>
            <input
              type="number"
              step="0.25"
              min="0"
              name="durationHours"
              defaultValue={studio.durationHours ?? ''}
            />
          </label>
          <label className="field">
            <span>Start date</span>
            <input type="date" name="startDate" defaultValue={toDateValue(studio.startDate)} />
          </label>
          <div className="field">
            <div className="field-label-row">
              <span>End date</span>
              <label className="field-checkbox-inline">
                <input
                  type="checkbox"
                  checked={noEndDate}
                  onChange={(e) => setNoEndDate(e.target.checked)}
                />
                No end date
              </label>
            </div>
            <input
              type="date"
              name="endDate"
              defaultValue={toDateValue(studio.endDate)}
              disabled={noEndDate}
            />
          </div>
        </div>
        <ValidationSummaryPanel
          title="Basics validation"
          hideWhenClean
          issues={[...(!studio.slug ? issues(['Slug is still missing.'], 'warning') : [])]}
        />
      </section>

      {/* ── Taxonomy ───────────────────────────────────────────────────────── */}
      <section
        id="tour-taxonomy"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'taxonomy' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Taxonomy</h3>
          <StatusBadge tone={sectionStatus.basics}>{sectionStatus.basics}</StatusBadge>
        </div>
        <p>Set discovery and catalog classification posture.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Tour type</span>
            <input type="text" name="tourType" defaultValue={asString(taxonomy?.tourType)} />
          </label>
          <label className="field">
            <span>Activity type</span>
            <input
              type="text"
              name="activityType"
              defaultValue={asString(taxonomy?.activityType)}
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select name="categoryId" defaultValue={studio.categoryId ?? ''}>
              <option value="">Select category</option>
              {studio.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Destination</span>
            <select name="destinationId" defaultValue={studio.destinationId ?? ''}>
              <option value="">Select destination</option>
              {studio.destinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Location</span>
            <select name="locationId" defaultValue={studio.locationId ?? ''}>
              <option value="">Select location</option>
              {studio.locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                  {l.country ? ` (${l.country})` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Experience level</span>
            <input
              type="text"
              name="experienceLevel"
              defaultValue={asString(taxonomy?.experienceLevel)}
            />
          </label>
        </div>
        {/* P2-03: Tags → TagChipInput (replaces newline textareas) */}
        <TagChipInput
          name="tags"
          label="Tags"
          defaultValue={joinLines(asStringList(taxonomy?.tags))}
          placeholder="Type a tag and press Enter…"
          hint="General discovery tags for this tour."
          onChange={markDirty}
        />
        <div className="studio-form-grid">
          <TagChipInput
            name="audienceTags"
            label="Traveler segment tags"
            defaultValue={joinLines(asStringList(taxonomy?.audienceTags))}
            placeholder="e.g. families, couples…"
            hint="Storefront traveler segments used for filtering and merchandising."
            onChange={markDirty}
          />
          <TagChipInput
            name="travelStyleTags"
            label="Travel style tags"
            defaultValue={joinLines(asStringList(taxonomy?.travelStyleTags))}
            placeholder="e.g. adventure, cultural…"
            onChange={markDirty}
          />
          <TagChipInput
            name="seasonalityTags"
            label="Seasonality tags"
            defaultValue={joinLines(asStringList(taxonomy?.seasonalityTags))}
            placeholder="e.g. summer, year-round…"
            onChange={markDirty}
          />
          <TagChipInput
            name="activityBadges"
            label="Activity badges"
            defaultValue={joinLines(asStringList(taxonomy?.activityBadges))}
            placeholder="e.g. outdoor, guided…"
            onChange={markDirty}
          />
        </div>
        <div className="studio-form-grid">
          <label className="field">
            <span>Pickup classification</span>
            <input
              type="text"
              name="pickupClassification"
              defaultValue={asString(taxonomy?.pickupClassification)}
            />
          </label>
        </div>
        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input type="checkbox" name="isFeatured" defaultChecked={studio.isFeatured} />
            <span>Featured</span>
          </label>
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="isPrivate"
              defaultChecked={asBoolean(adminFlags?.private)}
            />
            <span>Private</span>
          </label>
          <label className="studio-checkbox">
            <input type="checkbox" name="isCombo" defaultChecked={asBoolean(adminFlags?.combo)} />
            <span>Combo</span>
          </label>
        </div>
      </section>

      {/* ── Media ──────────────────────────────────────────────────────────── */}
      <section
        id="tour-media"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'media' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Media</h3>
          <StatusBadge tone={sectionStatus.media}>{sectionStatus.media}</StatusBadge>
        </div>
        <p>Control hero and gallery quality.</p>
        <div className="studio-form-grid">
          <div className="field-span-full">
            <MediaPickerField
              name="mainImage"
              label="Hero image"
              defaultValue={studio.heroImage ?? ''}
              assets={mediaAssets}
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
              hint="Additional images for the gallery carousel (one per line, or browse to select)."
              onChange={markDirty}
            />
          </div>
          <label className="field">
            <span>Media alt text</span>
            <input type="text" name="mediaAltText" defaultValue={asString(media?.altText)} />
          </label>
          <label className="field">
            <span>Media tags</span>
            <textarea
              name="mediaTags"
              rows={3}
              defaultValue={joinLines(asStringList(media?.tags))}
            />
          </label>
          <label className="field">
            <span>Quality notes</span>
            <textarea
              name="mediaQualityNotes"
              rows={3}
              defaultValue={asString(media?.qualityNotes)}
            />
          </label>
          <label className="field">
            <span>Video URL</span>
            <input
              type="url"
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
            <input
              type="url"
              name="verticalVideo"
              defaultValue={studio.verticalVideo ?? ''}
              onChange={(event) => {
                setVerticalVideoState(event.target.value);
                markDirty();
              }}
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

      {/* ── Variants & Pricing ──────────────────────────────────────────── */}
      <section
        id="tour-pricing-availability"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'pricing-availability' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Variants & Pricing</h3>
          <StatusBadge tone={sectionStatus['pricing-availability']}>
            {sectionStatus['pricing-availability']}
          </StatusBadge>
        </div>
        <p>Set base pricing posture and manage option linkage.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Base price</span>
            <input type="number" step="0.01" min="0" name="price" defaultValue={studio.price} />
          </label>
          <label className="field">
            <span>Pricing type</span>
            <select name="pricingType" defaultValue={studio.pricingType ?? 'PER_PERSON'}>
              <option value="PER_PERSON">Per person</option>
              <option value="PER_GROUP">Per group</option>
              <option value="PER_HOUR">Per hour</option>
            </select>
          </label>
          <label className="field">
            <span>Adult price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="adultPrice"
              defaultValue={studio.adultPrice ?? ''}
            />
          </label>
          <label className="field">
            <span>Child price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="childPrice"
              defaultValue={studio.childPrice ?? ''}
            />
          </label>
          <label className="field">
            <span>Infant price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="infantPrice"
              defaultValue={studio.infantPrice ?? ''}
            />
          </label>
          <label className="field">
            <span>Currency</span>
            <input type="text" name="currency" defaultValue={studio.currency} />
          </label>
          <label className="field">
            <span>Capacity</span>
            <input
              type="number"
              min="1"
              step="1"
              name="capacity"
              defaultValue={studio.capacity ?? 20}
            />
          </label>
        </div>

        {/* P1-06: Booking questions — replaced textarea with InlineRepeaterTable */}
        <InlineRepeaterTable
          name="bookingQuestions"
          label="Booking questions"
          columns={bookingQuestionColumns}
          value={bookingQuestionRows}
          addLabel="Add question"
          emptyMessage="No booking questions configured."
          hint="Questions shown to the customer during checkout."
          onChange={(rows) => {
            setBookingQuestionRows(rows);
            markDirty();
          }}
        />

        {/* P1-06: Add-ons — replaced textarea with InlineRepeaterTable */}
        <InlineRepeaterTable
          name="addons"
          label="Add-ons"
          columns={addonColumns}
          value={addonRows}
          addLabel="Add add-on"
          emptyMessage="No add-ons configured."
          hint="Optional extras customers can purchase at booking."
          onChange={(rows) => {
            setAddonRows(rows);
            markDirty();
          }}
        />

        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input type="checkbox" name="isGroupPackage" defaultChecked={studio.isGroupPackage} />
            <span>Group/package pricing</span>
          </label>
        </div>

        {/* P2-10: OptionSummaryList — compact list of linked options */}
        <div className="studio-option-summary-list">
          <input type="hidden" name="optionsOrder" value={optionsList.map((o) => o.id).join(',')} />
          <div className="studio-option-summary-list-header">
            <span>Options ({optionsList.length})</span>
            <button
              type="button"
              className="control-secondary-link"
              onClick={() => onOpenOptions?.()}
            >
              Open options drawer
            </button>
          </div>
          {optionsList.length === 0 ? (
            <p className="studio-option-summary-empty">
              No options yet. At least one active option with a price is required to publish.
            </p>
          ) : (
            <ul className="studio-option-summary-items">
              {optionsList.map((opt: TourStudioOptionCard) => (
                <li
                  key={opt.id}
                  className="studio-option-summary-item"
                  data-dragging={draggingOptionId === opt.id ? 'true' : undefined}
                  data-drag-over={
                    dragOverOptionId === opt.id && draggingOptionId !== opt.id ? 'true' : undefined
                  }
                  draggable
                  onDragStart={(e) => handleOptionDragStart(e, opt.id)}
                  onDragOver={(e) => handleOptionDragOver(e, opt.id)}
                  onDragLeave={() => setDragOverOptionId(null)}
                  onDrop={(e) => handleOptionDrop(e, opt.id)}
                  onDragEnd={handleOptionDragEnd}
                >
                  <span
                    className="studio-option-drag-handle"
                    aria-hidden="true"
                    title="Drag to reorder"
                  >
                    ⠿
                  </span>
                  <div className="studio-option-summary-item-main">
                    <span className="studio-option-summary-item-title">{opt.title}</span>
                    <span className="studio-option-summary-item-price">{opt.priceLabel}</span>
                    <StatusBadge tone={opt.state}>{opt.state}</StatusBadge>
                  </div>
                  <div className="studio-option-summary-item-meta">
                    <span>{opt.readinessScore}% ready</span>
                    {opt.isDefault && <span className="studio-option-summary-badge">Default</span>}
                    {opt.isPopular && <span className="studio-option-summary-badge">Popular</span>}
                  </div>
                  <button
                    type="button"
                    className="studio-option-summary-item-edit"
                    onClick={() => onOpenOptions?.(opt.id)}
                  >
                    Edit
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ── Availability ───────────────────────────────────────────────────── */}
      <section
        id="tour-availability"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'availability' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Availability</h3>
          <StatusBadge tone={sectionStatus.availability}>{sectionStatus.availability}</StatusBadge>
        </div>
        <p>Schedule and capacity health across all active options.</p>
        <AvailabilityOperationsPanel
          options={studio.options}
          tourId={studio.tour.id ?? ''}
          onEditOption={(optionId) => onOpenOptions?.(optionId)}
          onBulkBlockDates={async (optionIds, startDate, endDate, reason) => {
            const result = await bulkBlockDatesAction(
              studio.tour.id ?? '',
              optionIds,
              startDate,
              endDate,
              reason
            );
            if (result.success) toast.success(result.message);
            else toast.error(result.message);
          }}
          onBulkUnblockDates={async (optionIds, startDate, endDate) => {
            const result = await bulkUnblockDatesAction(
              studio.tour.id ?? '',
              optionIds,
              startDate,
              endDate
            );
            if (result.success) toast.success(result.message);
            else toast.error(result.message);
          }}
          onBulkAdjustCapacity={async (optionIds, mode, maxGuests) => {
            const result = await bulkAdjustCapacityAction(
              studio.tour.id ?? '',
              optionIds,
              mode,
              maxGuests
            );
            if (result.success) toast.success(result.message);
            else toast.error(result.message);
          }}
          onCloneSchedule={async (sourceId, targetIds) => {
            const result = await cloneScheduleAction(studio.tour.id ?? '', sourceId, targetIds);
            if (result.success) toast.success(result.message);
            else toast.error(result.message);
          }}
        />
      </section>

      {/* ── Logistics ──────────────────────────────────────────────────────── */}
      <section
        id="tour-meeting-point"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'meeting-point' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Logistics</h3>
          <StatusBadge tone={sectionStatus['meeting-point']}>
            {sectionStatus['meeting-point']}
          </StatusBadge>
        </div>
        <p>Configure meeting, pickup, and route logistics.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Meeting type</span>
            <select
              name="meetingType"
              defaultValue={asString(meetingInfo?.meetingType)}
              onChange={(e) => {
                setMeetingTypeState(e.target.value);
                markDirty();
              }}
            >
              <option value="">Select meeting type</option>
              <option value="MEETING_POINT">Meeting point</option>
              <option value="PICKUP_ONLY">Pickup only</option>
              <option value="MEET_OR_PICKUP">Meet or pickup</option>
              <option value="CUSTOM">Custom logistics</option>
            </select>
          </label>
          {meetingTypeState !== 'MEETING_POINT' && customPickupState && (
            <label className="field">
              <span>Pickup details</span>
              <input
                type="text"
                name="pickupDetails"
                defaultValue={asString(meetingInfo?.pickupDetails)}
              />
            </label>
          )}
          <label className="field">
            <span>Arrival guidance</span>
            <input
              type="text"
              name="arrivalGuidance"
              defaultValue={asString(meetingInfo?.arrivalGuidance)}
            />
          </label>
          {meetingTypeState !== 'MEETING_POINT' && customPickupState && (
            <label className="field">
              <span>Pickup timing offset (minutes)</span>
              <input
                type="number"
                step="1"
                name="pickupTimingOffset"
                defaultValue={
                  meetingInfo?.pickupTimingOffset ? String(meetingInfo.pickupTimingOffset) : ''
                }
              />
            </label>
          )}
          {meetingTypeState !== 'MEETING_POINT' && !customPickupState ? (
            <p className="field-hint field-span-full">
              Custom pickup is disabled, so pickup-specific inputs are suppressed.
            </p>
          ) : null}
        </div>

        {meetingTypeState !== 'PICKUP_ONLY' && (
          <InlineRepeaterTable
            name="meetingPoints"
            label="Meeting points"
            columns={meetingPointColumns}
            value={meetingPointRows}
            addLabel="Add meeting point"
            emptyMessage="No meeting points configured."
            hint="Where guests should gather. At least one meeting point is required."
            onChange={(rows) => {
              setMeetingPointRows(rows);
              markDirty();
            }}
          />
        )}

        {meetingTypeState !== 'PICKUP_ONLY' && (
          <div className="field-span-full">
            <span className="studio-preset-label">Meeting point map</span>
            <GoogleMapsPicker
              lat={primaryMeetingPoint.lat}
              lng={primaryMeetingPoint.lng}
              address={primaryMeetingPoint.address}
              onLocationChange={handlePrimaryMeetingPointChange}
            />
            <span className="field-hint">
              Map updates the first meeting point row. You can still add additional points in the
              table above.
            </span>
          </div>
        )}

        <div className="studio-checkbox-grid">
          {meetingTypeState !== 'MEETING_POINT' && (
            <label className="studio-checkbox">
              <input
                type="checkbox"
                name="customPickupToggle"
                defaultChecked={asBoolean(meetingInfo?.customPickupToggle)}
                onChange={(e) => {
                  setCustomPickupState(e.target.checked);
                  markDirty();
                }}
              />
              <span>Custom pickup enabled</span>
            </label>
          )}
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="endAtMeetingPoint"
              defaultChecked={asBoolean(meetingInfo?.endAtMeetingPoint)}
            />
            <span>Ends at meeting point</span>
          </label>
        </div>
      </section>

      {/* ── About this activity ────────────────────────────────────────────── */}
      <section
        id="tour-about-activity"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'about-activity' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>About this activity</h3>
          <StatusBadge tone={sectionStatus['about-activity']}>
            {sectionStatus['about-activity']}
          </StatusBadge>
        </div>
        <p>Controlled storefront trust facts shown on the product detail page.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Cancellation label</span>
            <input
              type="text"
              name="cancellationLabel"
              defaultValue={asString(aboutActivity?.cancellation)}
              list="cancellation-presets"
              placeholder="Select or type a cancellation label"
            />
            <datalist id="cancellation-presets">
              {CANCELLATION_LABEL_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Ticket type label</span>
            <input
              type="text"
              name="ticketTypeLabel"
              defaultValue={asString(aboutActivity?.ticketType)}
              list="ticket-type-presets"
              placeholder="Select or type a ticket type"
            />
            <datalist id="ticket-type-presets">
              {TICKET_TYPE_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Confirmation label</span>
            <input
              type="text"
              name="confirmationLabel"
              defaultValue={asString(aboutActivity?.confirmation)}
              list="confirmation-presets"
              placeholder="Select or type a confirmation label"
            />
            <datalist id="confirmation-presets">
              {CONFIRMATION_LABEL_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Pickup label</span>
            <input
              type="text"
              name="pickupLabel"
              defaultValue={asString(aboutActivity?.pickup)}
              list="pickup-presets"
              placeholder="Select or type a pickup label"
            />
            <datalist id="pickup-presets">
              {PICKUP_LABEL_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Accessibility label</span>
            <input
              type="text"
              name="accessibilityLabel"
              defaultValue={asString(aboutActivity?.accessibility)}
              list="accessibility-presets"
              placeholder="Select or type an accessibility label"
            />
            <datalist id="accessibility-presets">
              {ACCESSIBILITY_LABEL_PRESETS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Duration label</span>
            <input
              type="text"
              name="aboutDurationLabel"
              defaultValue={studio.durationText ?? ''}
              placeholder="e.g. 3 hours"
              disabled
            />
            <span className="field-hint">Inherited from Basics → Duration label</span>
          </label>
          <label className="field">
            <span>Guide mode</span>
            <input type="text" name="guideMode" defaultValue={asString(guideInfo?.inPersonType)} />
          </label>
          <label className="field">
            <span>Guide notes</span>
            <textarea name="guideNotes" rows={3} defaultValue={asString(guideInfo?.notes)} />
          </label>
        </div>
        <div className="field-span-full">
          <LanguageCoverageMatrix
            guideName="guideLanguages"
            audioName="audioGuideLanguages"
            writtenName="writtenGuideLanguages"
            label="Language coverage"
            hint="Select which delivery modes are available for each language."
            defaultGuide={joinSupportedLangs(supportedLangs, 'inPerson')}
            defaultAudio={joinSupportedLangs(supportedLangs, 'audio')}
            defaultWritten={joinSupportedLangs(supportedLangs, 'written')}
            onChange={markDirty}
          />
        </div>
        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="reserveNowPayLater"
              defaultChecked={asBoolean(aboutActivity?.reserveNowPayLater)}
            />
            <span>Reserve now pay later</span>
          </label>
        </div>
      </section>

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <section
        id="tour-content"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'content' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Content</h3>
          <StatusBadge tone={sectionStatus.itinerary}>{sectionStatus.itinerary}</StatusBadge>
        </div>
        <p>Compose descriptions, highlights, inclusions and FAQ entries.</p>
        <div className="studio-form-grid">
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
            <textarea name="description" rows={5} defaultValue={studio.description ?? ''} />
          </label>
          <label className="field field-span-full">
            <span>Highlights</span>
            <textarea name="highlights" rows={4} defaultValue={joinLines(studio.highlights)} />
          </label>
          <label className="field">
            <span>Inclusions</span>
            <textarea name="includes" rows={4} defaultValue={joinLines(studio.includes)} />
          </label>
          <label className="field">
            <span>Exclusions</span>
            <textarea name="excludes" rows={4} defaultValue={joinLines(studio.excludes)} />
          </label>
        </div>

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
                  ✕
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
          label="FAQ entries"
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

      {/* ── Important info ─────────────────────────────────────────────────── */}
      <section
        id="tour-important-info"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'important-info' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Important info</h3>
          <StatusBadge tone={sectionStatus['important-info']}>
            {sectionStatus['important-info']}
          </StatusBadge>
        </div>
        <p>Rules, restrictions, and safety information shown to guests before booking.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Important info</span>
            <textarea
              name="importantInfo"
              rows={4}
              defaultValue={joinLines(studio.importantInfo)}
            />
          </label>
          <label className="field">
            <span>What to bring</span>
            <textarea
              name="whatToBring"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.whatToBring))}
            />
          </label>
          <label className="field">
            <span>Not allowed</span>
            <textarea
              name="notAllowed"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.notAllowed))}
            />
          </label>
          <label className="field">
            <span>Not suitable for</span>
            <textarea
              name="notSuitableFor"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.notSuitableFor))}
            />
          </label>
          <label className="field">
            <span>Know before you go</span>
            <textarea
              name="knowBeforeYouGo"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.knowBeforeYouGo))}
            />
          </label>
          <label className="field">
            <span>Accessibility notes</span>
            <textarea
              name="accessibilityNotes"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.accessibilityNotes))}
            />
          </label>
          <label className="field">
            <span>Age restrictions</span>
            <textarea
              name="ageRestrictions"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.ageRestrictions))}
            />
          </label>
          <label className="field">
            <span>Weather notes</span>
            <textarea
              name="weatherNotes"
              rows={4}
              defaultValue={joinLines(asStringList(importantDetails?.weatherNotes))}
            />
          </label>
        </div>
      </section>

      {/* ── SEO & Merchandising ────────────────────────────────────────────── */}
      <section
        id="tour-homepage-merchandising"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'homepage-merchandising' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>SEO & Merchandising</h3>
          <StatusBadge tone={sectionStatus['homepage-merchandising']}>
            {sectionStatus['homepage-merchandising']}
          </StatusBadge>
        </div>
        <p>Control homepage eligibility, badges, listing posture, and search-facing placement.</p>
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
                type="number"
                min="0"
                step="1"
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

      {/* ── Preview & QA ───────────────────────────────────────────────────── */}
      <section
        id="tour-preview"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'preview' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Preview & QA</h3>
          <StatusBadge tone={sectionStatus.preview}>{sectionStatus.preview}</StatusBadge>
        </div>
        <p>Review blockers, readiness, and storefront preview before publishing.</p>
        <div className="studio-fact-grid">
          <div>
            <span>Tour</span>
            <strong>{studio.tour.title}</strong>
          </div>
          <div>
            <span>Readiness</span>
            <strong>{studio.tour.readinessScore}%</strong>
          </div>
          <div>
            <span>Options</span>
            <strong>{studio.options.length}</strong>
          </div>
          <div>
            <span>Content score</span>
            <strong>{computeContentScore(studio)}/100</strong>
          </div>
        </div>
        <div className="studio-inline-preview-grid">
          <article className="ts-preview-card studio-inline-preview-card">
            <span className="panel-kicker">Desktop PDP preview</span>
            <strong>{studio.tour.title || 'Untitled tour'}</strong>
            <p>{studio.description || 'Add a long description for PDP detail.'}</p>
            <div className="ts-preview-card-meta">
              <span>{studio.durationText || 'Duration pending'}</span>
              <span>{defaultOption?.priceLabel || 'Price pending'}</span>
              <span>{studio.meetingMode}</span>
            </div>
          </article>

          <article className="ts-preview-card studio-inline-preview-card" data-mobile="true">
            <span className="panel-kicker">Mobile PDP preview</span>
            <strong>{studio.tour.title || 'Untitled tour'}</strong>
            <p>{studio.subtitle || 'Add a subtitle for mobile listing context.'}</p>
            <div className="ts-preview-card-meta">
              <span>{defaultOption?.priceLabel || 'Price pending'}</span>
              <span>{studio.highlights.length} highlight(s)</span>
            </div>
          </article>

          <article className="ts-preview-card studio-inline-preview-card">
            <span className="panel-kicker">Listing card preview</span>
            <strong>{studio.tour.title || 'Untitled tour'}</strong>
            <p>{studio.subtitle || 'Add a subtitle for listing snippets.'}</p>
            <div className="ts-preview-card-meta">
              <span>{studio.durationText || 'Duration pending'}</span>
              <span>{defaultOption?.priceLabel || 'Price pending'}</span>
            </div>
            {defaultOption?.summaryBullets?.length ? (
              <ul className="ts-preview-bullets">
                {defaultOption.summaryBullets.slice(0, 3).map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : (
              <p className="ts-preview-muted">Add option summary bullets for stronger cards.</p>
            )}
          </article>

          <article className="ts-preview-card studio-inline-preview-card">
            <span className="panel-kicker">Checkout summary preview</span>
            <strong>{defaultOption?.title || 'Default option missing'}</strong>
            <p>{defaultOption?.cancellationSummary || 'Cancellation summary pending.'}</p>
            <div className="ts-preview-card-meta">
              <span>{defaultOption?.priceLabel || 'Price pending'}</span>
              <span>{studio.meetingMode}</span>
              <span>{studio.bookingQuestionsCount} booking question(s)</span>
            </div>
          </article>
        </div>
        {onOpenPreview ? (
          <div className="stack-row" style={{ marginTop: 12 }}>
            <button type="button" className="control-secondary-link" onClick={onOpenPreview}>
              Open manual preview panel
            </button>
          </div>
        ) : null}

        {/* Option consistency checker */}
        {studio.options.length > 1 && (
          <div className="studio-option-consistency">
            <span className="studio-preset-label">Option consistency</span>
            {optionConsistencyIssues.length === 0 ? (
              <p className="field-hint">All options are consistent.</p>
            ) : (
              <ul className="studio-whats-left-list">
                {optionConsistencyIssues.map((issue) => (
                  <li key={issue.id} className="studio-whats-left-item" data-done="false">
                    <span className="studio-whats-left-icon" aria-hidden="true">
                      ✗
                    </span>
                    <span className="studio-whats-left-detail">{issue.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Readiness checklist */}
        <div className="studio-whats-left">
          <span className="studio-whats-left-title">Readiness checklist</span>
          <ul className="studio-whats-left-list">
            {[
              {
                id: 'basics',
                label: 'Identity',
                done: sectionStatus.basics === 'ready',
                detail: studio.tour.title || 'Title missing',
                section: 'basics' as const,
              },
              {
                id: 'media',
                label: 'Hero image',
                done: sectionStatus.media === 'ready',
                detail: studio.heroImage ? 'Hero set' : 'Hero image required',
                section: 'media' as const,
              },
              {
                id: 'pricing',
                label: 'Pricing & options',
                done: studio.options.length > 0 && studio.price > 0,
                detail:
                  studio.options.length > 0
                    ? `${studio.options.length} option(s) · From $${studio.price}`
                    : 'No options configured',
                section: 'pricing-availability' as const,
              },
              {
                id: 'logistics',
                label: 'Meeting point',
                done: sectionStatus['meeting-point'] === 'ready',
                detail:
                  studio.meetingPointsCount > 0
                    ? `${studio.meetingPointsCount} point(s)`
                    : 'Meeting point required',
                section: 'meeting-point' as const,
              },
              {
                id: 'about-activity',
                label: 'Trust signals',
                done: sectionStatus['about-activity'] === 'ready',
                detail:
                  sectionStatus['about-activity'] === 'ready'
                    ? 'Trust signals configured'
                    : 'Missing cancellation/ticket type labels',
                section: 'about-activity' as const,
              },
              {
                id: 'content',
                label: 'Content',
                done: sectionStatus.content === 'ready',
                detail:
                  studio.highlights.length >= 3
                    ? `${studio.highlights.length} highlights`
                    : `${studio.highlights.length}/3 required`,
                section: 'content' as const,
              },
              {
                id: 'important-info',
                label: 'Important info',
                done: sectionStatus['important-info'] === 'ready',
                detail:
                  sectionStatus['important-info'] === 'ready'
                    ? 'Guest info configured'
                    : 'Consider adding safety/restriction info',
                section: 'important-info' as const,
              },
              {
                id: 'availability',
                label: 'Availability',
                done: sectionStatus.availability === 'ready',
                detail:
                  sectionStatus.availability === 'ready'
                    ? 'All options sellable'
                    : 'Schedule or capacity issues remain',
                section: 'availability' as const,
              },
              {
                id: 'merchandising',
                label: 'SEO & Merchandising',
                done: sectionStatus['homepage-merchandising'] === 'ready',
                detail:
                  sectionStatus['homepage-merchandising'] === 'ready'
                    ? 'Merchandising complete'
                    : 'Missing badges, trust labels, or feature settings',
                section: 'homepage-merchandising' as const,
              },
            ].map((item) => (
              <li
                key={item.id}
                className="studio-whats-left-item"
                data-done={item.done ? 'true' : 'false'}
              >
                <span className="studio-whats-left-icon" aria-hidden="true">
                  {item.done ? '✓' : '✗'}
                </span>
                <span className="studio-whats-left-label">{item.label}</span>
                <span className="studio-whats-left-detail">{item.detail}</span>
                {!item.done && (
                  <button
                    type="button"
                    className="studio-whats-left-fix"
                    onClick={() => handleToggleSection(item.section)}
                  >
                    Fix ↗
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <PublishReadinessPanel
          score={studio.tour.readinessScore}
          blockers={studio.blockers.length}
          warnings={studio.warnings.length}
          draftState={studio.tour.lifecycle}
          lastUpdated={studio.tour.updatedLabel}
          actions={
            <>
              {!isCreate ? (
                <Link href={`/tours/${studio.tour.id}/preview`} className="control-secondary-link">
                  Preview
                </Link>
              ) : null}
              <Link href="/tours?view=unpublished" className="control-secondary-link">
                Publish queue
              </Link>
            </>
          }
        />
      </section>

      {/* P1-02: Sticky bar contains ONLY the save action — back link is in the header */}
      {isDirty ? (
        <UnsavedChangesBar message="You have unsaved tour changes. Save before leaving this editor." />
      ) : null}
      <div
        className={`sticky-action-bar sticky-action-bar-save-only${dialogMode ? 'ts-dialog-sticky-bar' : ''}`}
      >
        <div>
          <strong>
            {isCreate
              ? (createCta?.heading ?? 'Create draft and continue in studio')
              : 'Save changes safely'}
          </strong>
          <span>
            {studio.blockers.length
              ? `${studio.blockers.length} blocker(s) remain.`
              : `${studio.warnings.length} warning(s) remain.`}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          <StudioSubmitButton
            idleLabel={
              isCreate ? (createCta?.idleLabel ?? 'Create draft tour') : 'Save studio changes'
            }
            pendingLabel={
              isCreate ? (createCta?.pendingLabel ?? 'Creating draft...') : 'Saving changes...'
            }
          />
        </div>
      </div>
    </form>
  );
}
