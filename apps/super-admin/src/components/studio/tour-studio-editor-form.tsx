'use client';

import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  createTourStudioAction,
  type StudioMutationState,
  updateTourStudioAction,
} from '@/app/(protected)/tours/actions';
import { useUnsavedChanges } from '@/lib/use-unsaved-changes';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  UnsavedChangesBar,
  ValidationSummaryPanel,
} from '@/components/ui/control-plane-primitives';
import { InlineRepeaterTable, type RowData } from '@/components/data/inline-repeater-table';
import {
  MediaPickerField,
  MediaPickerMultiField,
  type MediaPickerAsset,
} from '@/components/feature/media/media-picker-field';
import { GoogleMapsPicker } from '@/components/forms/google-maps-picker';
import { useToast } from '@/components/ui/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import type { SuperAdminTourStudio, TourStudioOptionCard } from '@/lib/super-admin-studio-data';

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

// â”€â”€â”€ Serialisers for InlineRepeaterTable initial values â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

// â”€â”€â”€ Column definitions for InlineRepeaterTable â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

// â”€â”€â”€ Section definitions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function toCanonicalTourStudioSection(section: TourStudioSection | undefined): TourStudioSection {
  return section ?? DEFAULT_TOUR_STUDIO_SECTION;
}

// â”€â”€â”€ Content scoring â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function getDefaultOption(studio: SuperAdminTourStudio): TourStudioOptionCard | null {
  return studio.options.find((option) => option.isDefault) ?? studio.options[0] ?? null;
}

// â”€â”€â”€ Tour Studio form â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

// â”€â”€â”€ Main component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

  const { isDirty, markDirty, markClean } = useUnsavedChanges();
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const toast = useToast();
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
  const media = asRecord(tourContent?.media);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const importantDetails = asRecord(tourContent?.important);
  const seo = asRecord(tourContent?.seo);

  // â”€â”€ Controlled InlineRepeaterTable state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [itineraryRows, setItineraryRows] = useState<RowData[]>(() =>
    parseItineraryRows(studio.itineraryDraft)
  );
  const [faqRows, setFaqRows] = useState<RowData[]>(() => parseFaqRows(tourContent?.faqs));

  // â”€â”€ Conditional form behavior state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const [isFeaturedState, setIsFeaturedState] = useState<boolean>(() => studio.isFeatured);
  const [videoUrlState, setVideoUrlState] = useState<string>(studio.videoUrl ?? '');
  const [verticalVideoState, setVerticalVideoState] = useState<string>(studio.verticalVideo ?? '');
  const defaultOption = useMemo(() => getDefaultOption(studio), [studio]);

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

  // â”€â”€ Controlled merchandising preset state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
      {/* â”€â”€ Basics â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section
        id="tour-basics"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'basics' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Basics</h3>
          <StatusBadge tone={sectionStatus.basics}>{sectionStatus.basics}</StatusBadge>
        </div>
        <p>Define product identity and core catalog shell metadata.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Title</span>
            <input type="text" name="title" defaultValue={studio.tour.title} required />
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
            <span>Marketing duration label</span>
            <input type="text" name="durationText" defaultValue={studio.durationText ?? ''} />
          </label>
        </div>
        <ValidationSummaryPanel
          title="Basics validation"
          hideWhenClean
          issues={[
            ...(!studio.slug ? issues(['Slug is still missing.'], 'warning') : []),
            ...(!studio.categoryId ? issues(['Category is still missing.'], 'warning') : []),
            ...(!studio.destinationId ? issues(['Destination is still missing.'], 'warning') : []),
            ...(!studio.locationId ? issues(['Location is still missing.'], 'warning') : []),
          ]}
        />
      </section>

      {/* â”€â”€ Media â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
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

      <input type="hidden" name="optionsOrder" value={studio.options.map((o) => o.id).join(',')} />

      {/* â”€â”€ Availability â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section
        id="tour-options-overview"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'options-overview' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Options overview</h3>
          <StatusBadge tone={sectionStatus['options-overview']}>
            {sectionStatus['options-overview']}
          </StatusBadge>
        </div>
        <p>
          Option-level schedule, capacity, and pricing posture are managed in Option Studio. Review
          readiness here, then open the option drawer for edits.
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
                    {[option.priceLabel, option.scheduleSummary, option.capacitySummary]
                      .filter(Boolean)
                      .join(' Â· ')}
                  </span>
                  <button
                    type="button"
                    className="studio-whats-left-fix"
                    onClick={() => onOpenOptions?.(option.id)}
                  >
                    Edit option â†’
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
            onClick={() => onOpenOptions?.()}
          >
            Open Option Studio
          </button>
        </div>
      </section>

      {/* â”€â”€ About this activity â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section
        id="tour-summary-trust"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'summary-trust' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Summary & trust</h3>
          <StatusBadge tone={sectionStatus['summary-trust']}>
            {sectionStatus['summary-trust']}
          </StatusBadge>
        </div>
        <p>
          Product-level trust signals and shared marketing posture shown on the product detail page.
        </p>
        <div className="studio-fact-grid">
          <div>
            <span>From price</span>
            <strong>{studio.fromPriceSummary}</strong>
          </div>
          <div>
            <span>Active options</span>
            <strong>{studio.activeOptionsCount}</strong>
          </div>
          <div>
            <span>Aggregated logistics</span>
            <strong>{studio.aggregatedLogisticsSummary}</strong>
          </div>
          <div>
            <span>Duration label</span>
            <strong>{studio.durationText || 'Set in Basics'}</strong>
          </div>
        </div>
        <div className="studio-fact-grid">
          <div>
            <span>Aggregated languages</span>
            <strong>{studio.aggregatedLanguageSummary}</strong>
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
        <p className="field-hint">
          Price, language, logistics, and cancellation summaries are derived from active options and
          shown here as read-only product rollups.
        </p>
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

      {/* Highlights */}
      <section
        id="tour-highlights"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'highlights' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Highlights</h3>
          <StatusBadge tone={sectionStatus.highlights}>{sectionStatus.highlights}</StatusBadge>
        </div>
        <p>Write the key bullets that sell this product quickly in lists and PDP headers.</p>
        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Highlights</span>
            <textarea name="highlights" rows={4} defaultValue={joinLines(studio.highlights)} />
          </label>
        </div>
      </section>

      {/* Description */}
      <section
        id="tour-description"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'description' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Description</h3>
          <StatusBadge tone={sectionStatus.description}>{sectionStatus.description}</StatusBadge>
        </div>
        <p>Maintain short and long marketing copy for storefront detail pages.</p>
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
        </div>
      </section>

      {/* Includes / Excludes */}
      <section
        id="tour-includes-excludes"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'includes-excludes' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Includes / Excludes</h3>
          <StatusBadge tone={sectionStatus['includes-excludes']}>
            {sectionStatus['includes-excludes']}
          </StatusBadge>
        </div>
        <p>Clarify what guests get and what they must plan separately.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Includes</span>
            <textarea name="includes" rows={4} defaultValue={joinLines(studio.includes)} />
          </label>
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
        data-collapsed={currentSection !== 'itinerary' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Itinerary</h3>
          <StatusBadge tone={sectionStatus.itinerary}>{sectionStatus.itinerary}</StatusBadge>
        </div>
        <p>Define stop-by-stop flow and supporting FAQ content.</p>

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
      {/* â”€â”€ Important info â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section
        id="tour-important-info"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'important-info' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Important Information</h3>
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

      {/* â”€â”€ SEO & Merchandising â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section
        id="tour-merchandising-seo"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'merchandising-seo' ? 'true' : 'false'}
      >
        <div className="studio-guided-section-head">
          <h3>Merchandising & SEO</h3>
          <StatusBadge tone={sectionStatus['merchandising-seo']}>
            {sectionStatus['merchandising-seo']}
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

      {/* P1-02: Sticky bar contains ONLY the save action â€” back link is in the header */}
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
