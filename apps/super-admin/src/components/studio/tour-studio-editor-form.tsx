'use client';

import Link from 'next/link';
import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  createTourStudioAction,
  type StudioMutationState,
  updateTourStudioAction,
} from '@/app/(protected)/catalog/actions';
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
import { TagChipInput } from '@/components/workspace/tag-chip-input';
import { useToast } from '@/components/workspace/toast';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import type { SuperAdminTourStudio, TourStudioOptionCard } from '@/lib/super-admin-studio-data';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: StudioMutationState = { status: 'idle', message: '' };

// ─── Data helpers (unchanged from original) ───────────────────────────────────

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function asBoolean(value: unknown) {
  return value === true;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean)
    : [];
}

function joinLines(values: string[]) {
  return values.join('\n');
}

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

function issues(messages: string[], severity: 'blocker' | 'warning') {
  return messages.map((message, index) => ({ id: `${severity}-${index}`, message, severity }));
}

// ─── Serialisers for InlineRepeaterTable initial values ──────────────────────

// ─── RowData parse helpers for InlineRepeaterTable ───────────────────────────

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => asRecord(item))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    : [];
}

function createRowId(prefix: string, index: number) {
  if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `${prefix}-${index}`;
}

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
  { key: 'lat', label: 'Lat', type: 'number' as const, width: '90px' },
  { key: 'lng', label: 'Lng', type: 'number' as const, width: '90px' },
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

const sections = [
  ['basics', 'Basics'],
  ['media', 'Media'],
  ['itinerary', 'Itinerary'],
  ['meeting-point', 'Meeting Point'],
  ['pricing-availability', 'Pricing & Availability'],
  ['options', 'Options'],
  ['preview', 'Preview'],
  ['homepage-merchandising', 'Homepage & Merchandising'],
] as const;

type CanonicalTourStudioSection = (typeof sections)[number][0];
type LegacyTourStudioSection =
  | 'taxonomy'
  | 'commercials'
  | 'logistics'
  | 'content'
  | 'quality'
  | 'seo'
  | 'publish';

export type TourStudioSection = CanonicalTourStudioSection | LegacyTourStudioSection;

function toCanonicalTourStudioSection(
  section: TourStudioSection | undefined
): CanonicalTourStudioSection {
  if (!section) return 'basics';
  if (section === 'taxonomy') return 'basics';
  if (section === 'commercials') return 'pricing-availability';
  if (section === 'logistics') return 'meeting-point';
  if (section === 'content') return 'itinerary';
  if (section === 'quality') return 'options';
  if (section === 'seo' || section === 'publish') return 'homepage-merchandising';
  return section;
}

// ─── Guarded back link ────────────────────────────────────────────────────────

function GuardedBackLink({
  href,
  confirmDiscard,
  children,
}: {
  href: string;
  confirmDiscard: () => boolean;
  children: React.ReactNode;
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!confirmDiscard()) {
      e.preventDefault();
    }
  };
  return (
    <Link href={href} className="studio-back-link" onClick={handleClick}>
      {children}
    </Link>
  );
}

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
    initialSection ?? 'basics'
  );
  const currentSection: CanonicalTourStudioSection | null = requestedSection
    ? toCanonicalTourStudioSection(requestedSection)
    : activeSection
      ? toCanonicalTourStudioSection(activeSection)
      : null;

  const handleToggleSection = useCallback(
    (sectionId: CanonicalTourStudioSection) => {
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

  const sectionStatus = useMemo(() => {
    const canonical = {
      basics: !studio.tour.title || !studio.status ? 'blocked' : 'ready',
      media: studio.heroImage ? 'ready' : 'blocked',
      itinerary: studio.itineraryStops.length > 0 ? 'ready' : 'watch',
      'meeting-point': studio.meetingPointsCount > 0 ? 'ready' : 'watch',
      'pricing-availability': studio.price > 0 && studio.options.length > 0 ? 'ready' : 'watch',
      options:
        studio.options.length === 0
          ? 'blocked'
          : studio.options.some((option) => option.isDefault)
            ? 'ready'
            : 'watch',
      preview: studio.previewSurfaces.length ? 'ready' : 'watch',
      'homepage-merchandising':
        studio.isFeatured || studio.badge || studio.customTag ? 'ready' : 'watch',
    } as const;

    return {
      ...canonical,
      taxonomy: canonical.basics,
      commercials: canonical['pricing-availability'],
      logistics: canonical['meeting-point'],
      content: canonical.itinerary,
      quality: canonical.options,
      seo: canonical['homepage-merchandising'],
      publish: canonical['homepage-merchandising'],
    };
  }, [studio]);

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
          {sections.map(([id, label]) => (
            <a
              key={id}
              href={`#tour-${id}`}
              className="studio-section-nav-link"
              data-active={currentSection === id ? 'true' : 'false'}
              onClick={(event) => {
                event.preventDefault();
                handleToggleSection(id);
              }}
            >
              <span>{label}</span>
              <StatusBadge tone={sectionStatus[id]}>{sectionStatus[id]}</StatusBadge>
            </a>
          ))}
        </nav>
      ) : null}
      {/* ── Basics ─────────────────────────────────────────────────────────── */}
      <section
        id="tour-basics"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'basics' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('basics')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Basics</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.basics}>{sectionStatus.basics}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'basics' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Define identity and lifecycle metadata.</p>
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
          <label className="field">
            <span>End date</span>
            <input type="date" name="endDate" defaultValue={toDateValue(studio.endDate)} />
          </label>
        </div>
        {/* P1-TOUR-09: only render when there are issues */}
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
        data-collapsed={currentSection !== 'basics' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('basics')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Taxonomy</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.taxonomy}>{sectionStatus.taxonomy}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'basics' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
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
            label="Audience tags"
            defaultValue={joinLines(asStringList(taxonomy?.audienceTags))}
            placeholder="e.g. families, couples…"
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
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('media')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Media</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.media}>{sectionStatus.media}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'media' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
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
            <input type="url" name="videoUrl" defaultValue={studio.videoUrl ?? ''} />
          </label>
          <label className="field">
            <span>Vertical video</span>
            <input type="url" name="verticalVideo" defaultValue={studio.verticalVideo ?? ''} />
          </label>
          <label className="field">
            <span>Badge</span>
            <input type="text" name="badge" defaultValue={studio.badge ?? ''} />
          </label>
          <label className="field">
            <span>Custom tag</span>
            <input type="text" name="customTag" defaultValue={studio.customTag ?? ''} />
          </label>
        </div>
      </section>

      {/* ── Commercials ────────────────────────────────────────────────────── */}
      <section
        id="tour-commercials"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'pricing-availability' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('pricing-availability')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Commercials</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.commercials}>{sectionStatus.commercials}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'pricing-availability' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Set pricing posture and option linkage context.</p>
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
          <label className="field">
            <span>OTA price</span>
            <input
              type="number"
              step="0.01"
              min="0"
              name="otaPrice"
              defaultValue={studio.otaPrice ?? ''}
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
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="reserveNowPayLater"
              defaultChecked={asBoolean(aboutActivity?.reserveNowPayLater)}
            />
            <span>Reserve now pay later</span>
          </label>
        </div>

        {/* P2-10: OptionSummaryList — compact list of linked options */}
        <div className="studio-option-summary-list">
          <div className="studio-option-summary-list-header">
            <span>Options ({studio.options.length})</span>
            <button
              type="button"
              className="control-secondary-link"
              onClick={() => onOpenOptions?.()}
            >
              Open options drawer
            </button>
          </div>
          {studio.options.length === 0 ? (
            <p className="studio-option-summary-empty">
              No options yet. At least one active option with a price is required to publish.
            </p>
          ) : (
            <ul className="studio-option-summary-items">
              {studio.options.map((opt: TourStudioOptionCard) => (
                <li key={opt.id} className="studio-option-summary-item">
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
                    Edit in drawer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ── Logistics ──────────────────────────────────────────────────────── */}
      <section
        id="tour-logistics"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'meeting-point' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('meeting-point')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Logistics</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.logistics}>{sectionStatus.logistics}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'meeting-point' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Control meeting, pickup, guide, and route posture.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Cancellation label</span>
            <input
              type="text"
              name="cancellationLabel"
              defaultValue={asString(aboutActivity?.cancellation)}
            />
          </label>
          <label className="field">
            <span>Pickup label</span>
            <input type="text" name="pickupLabel" defaultValue={asString(aboutActivity?.pickup)} />
          </label>
          <label className="field">
            <span>Ticket type label</span>
            <input
              type="text"
              name="ticketTypeLabel"
              defaultValue={asString(aboutActivity?.ticketType)}
            />
          </label>
          <label className="field">
            <span>Confirmation label</span>
            <input
              type="text"
              name="confirmationLabel"
              defaultValue={asString(aboutActivity?.confirmation)}
            />
          </label>
          <label className="field">
            <span>Accessibility label</span>
            <input
              type="text"
              name="accessibilityLabel"
              defaultValue={asString(aboutActivity?.accessibility)}
            />
          </label>
          <label className="field">
            <span>Guide mode</span>
            <input type="text" name="guideMode" defaultValue={asString(guideInfo?.inPersonType)} />
          </label>
          <label className="field">
            <span>Guide notes</span>
            <textarea name="guideNotes" rows={3} defaultValue={asString(guideInfo?.notes)} />
          </label>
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
          <label className="field">
            <span>Meeting type</span>
            <select name="meetingType" defaultValue={asString(meetingInfo?.meetingType)}>
              <option value="">Select meeting type</option>
              <option value="MEETING_POINT">Meeting point</option>
              <option value="PICKUP_ONLY">Pickup only</option>
              <option value="MEET_OR_PICKUP">Meet or pickup</option>
              <option value="CUSTOM">Custom logistics</option>
            </select>
          </label>
          <label className="field">
            <span>Pickup details</span>
            <input
              type="text"
              name="pickupDetails"
              defaultValue={asString(meetingInfo?.pickupDetails)}
            />
          </label>
          <label className="field">
            <span>Arrival guidance</span>
            <input
              type="text"
              name="arrivalGuidance"
              defaultValue={asString(meetingInfo?.arrivalGuidance)}
            />
          </label>
          <label className="field">
            <span>Pickup timing offset</span>
            <input
              type="number"
              step="1"
              name="pickupTimingOffset"
              defaultValue={
                meetingInfo?.pickupTimingOffset ? String(meetingInfo.pickupTimingOffset) : ''
              }
            />
          </label>
        </div>

        {/* Replace pipe-delimited meeting points textarea with structured table */}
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

        {/* Replace pipe-delimited itinerary textarea with structured table */}
        <InlineRepeaterTable
          name="itineraryEntries"
          label="Itinerary"
          columns={itineraryColumns}
          value={itineraryRows}
          addLabel="Add stop"
          emptyMessage="No itinerary stops configured."
          hint="Step-by-step route and activity breakdown."
          onChange={(rows) => {
            setItineraryRows(rows);
            markDirty();
          }}
        />
        <div className="studio-checkbox-grid">
          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="customPickupToggle"
              defaultChecked={asBoolean(meetingInfo?.customPickupToggle)}
            />
            <span>Custom pickup enabled</span>
          </label>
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

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <section
        id="tour-content"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'itinerary' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('itinerary')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Content</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.content}>{sectionStatus.content}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'itinerary' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Compose public narrative, trust cues, and policy-facing copy.</p>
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
          <label className="field">
            <span>Important info</span>
            <textarea
              name="importantInfo"
              rows={4}
              defaultValue={joinLines(studio.importantInfo)}
            />
          </label>
          <label className="field">
            <span>Marketing badges</span>
            <textarea
              name="marketingBadges"
              rows={3}
              defaultValue={joinLines(asStringList(summary?.marketingBadges))}
            />
          </label>
          <label className="field">
            <span>Trust labels</span>
            <textarea
              name="trustLabels"
              rows={3}
              defaultValue={joinLines(asStringList(summary?.trustLabels))}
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

        {/* Replace pipe-delimited FAQ textarea with structured table */}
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
            <input type="checkbox" name="topRated" defaultChecked={asBoolean(summary?.topRated)} />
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
      </section>

      {/* ── Quality ────────────────────────────────────────────────────────── */}
      <section
        id="tour-quality"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'options' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('options')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Options</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.quality}>{sectionStatus.quality}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'options' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Manage option records without leaving Tour Studio context.</p>
        <div className="studio-option-summary-list">
          <div className="studio-option-summary-list-header">
            <span>Options ({studio.options.length})</span>
            <button
              type="button"
              className="control-secondary-link"
              onClick={() => onOpenOptions?.()}
            >
              Open options drawer
            </button>
          </div>
          {studio.options.length === 0 ? (
            <p className="studio-option-summary-empty">
              No options yet. Create a sellable option to make this tour bookable.
            </p>
          ) : (
            <ul className="studio-option-summary-items">
              {studio.options.map((opt: TourStudioOptionCard) => (
                <li key={opt.id} className="studio-option-summary-item">
                  <div className="studio-option-summary-item-main">
                    <span className="studio-option-summary-item-title">{opt.title}</span>
                    <span className="studio-option-summary-item-price">{opt.priceLabel}</span>
                    <StatusBadge tone={opt.state}>{opt.state}</StatusBadge>
                  </div>
                  <div className="studio-option-summary-item-meta">
                    <span>{opt.scheduleSummary}</span>
                    <span>{opt.languageSummary}</span>
                    {opt.isDefault && <span className="studio-option-summary-badge">Default</span>}
                    {opt.isPopular && <span className="studio-option-summary-badge">Popular</span>}
                  </div>
                  <button
                    type="button"
                    className="studio-option-summary-item-edit"
                    onClick={() => onOpenOptions?.(opt.id)}
                  >
                    Edit in drawer
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ValidationSummaryPanel
          title="Option readiness"
          hideWhenClean
          issues={
            studio.options.length === 0
              ? issues(['Add at least one active default option before publishing.'], 'warning')
              : studio.options.some((option) => option.isDefault)
                ? []
                : issues(['Assign one option as default.'], 'warning')
          }
        />
      </section>

      {/* ── Preview ────────────────────────────────────────────────────────── */}
      <section
        id="tour-preview"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'preview' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('preview')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Preview</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.preview}>{sectionStatus.preview}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'preview' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Operator and customer-facing summary snapshot.</p>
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
            <span>Preview surfaces</span>
            <strong>{studio.previewSurfaces.join(', ') || 'Not configured'}</strong>
          </div>
        </div>
        {onOpenPreview ? (
          <div className="stack-row" style={{ marginTop: 12 }}>
            <button type="button" className="control-secondary-link" onClick={onOpenPreview}>
              Open manual preview panel
            </button>
          </div>
        ) : null}
      </section>

      {/* ── SEO (P2-12: split from Publish) ────────────────────────────────── */}
      <section
        id="tour-seo"
        className="studio-guided-section"
        data-collapsed={currentSection !== 'homepage-merchandising' ? 'true' : 'false'}
      >
        <div
          className="studio-guided-section-head"
          onClick={() => handleToggleSection('homepage-merchandising')}
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
        >
          <h3>Homepage & Merchandising</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge tone={sectionStatus.seo}>{sectionStatus.seo}</StatusBadge>
            <span
              className="studio-section-chevron"
              data-expanded={currentSection === 'homepage-merchandising' ? 'true' : 'false'}
            >
              ▸
            </span>
          </div>
        </div>
        <p>Control homepage eligibility, merchandising badges, and taxonomy placements.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Homepage feature eligibility</span>
            <select name="isFeatured" defaultValue={studio.isFeatured ? 'true' : 'false'}>
              <option value="false">Not featured</option>
              <option value="true">Featured</option>
            </select>
          </label>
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
          <label className="field">
            <span>Category placement</span>
            <select name="categoryId" defaultValue={studio.categoryId ?? ''}>
              <option value="">Select category</option>
              {studio.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Destination placement</span>
            <select name="destinationId" defaultValue={asString(taxonomy?.destinationId)}>
              <option value="">Select destination</option>
              {studio.destinations.map((destination) => (
                <option key={destination.id} value={destination.id}>
                  {destination.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Primary badge</span>
            <input type="text" name="badge" defaultValue={studio.badge ?? ''} />
          </label>
          <label className="field">
            <span>Secondary tag</span>
            <input type="text" name="customTag" defaultValue={studio.customTag ?? ''} />
          </label>
          <label className="field field-span-full">
            <span>Merchandising badges</span>
            <textarea
              name="marketingBadges"
              rows={3}
              defaultValue={joinLines(asStringList(summary?.marketingBadges))}
              placeholder="One badge per line"
            />
          </label>
          <label className="field field-span-full">
            <span>Placement notes</span>
            <textarea
              name="searchSnippet"
              rows={3}
              defaultValue={asString(seo?.searchSnippet)}
              placeholder="Internal notes for homepage/category placement."
            />
          </label>
        </div>
      </section>

      {/* ── Publish ────────────────────────────────────────────────────────── */}
      <section id="tour-publish" className="studio-guided-section" data-collapsed="true">
        <div className="studio-guided-section-head">
          <h3>Publish</h3>
          <StatusBadge tone={sectionStatus.publish}>{sectionStatus.publish}</StatusBadge>
        </div>
        <p>
          Review blockers and storefront impact before publishing. All fields in this section are
          read-only.
        </p>

        {/* P2-09: "What's left" checklist */}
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
                id: 'commercials',
                label: 'Options',
                done: studio.options.length > 0 && studio.price > 0,
                detail:
                  studio.options.length > 0
                    ? `${studio.options.length} option(s) · From $${studio.price}`
                    : 'No options configured',
                section: 'commercials' as const,
              },
              {
                id: 'logistics',
                label: 'Meeting point',
                done: sectionStatus.logistics === 'ready',
                detail:
                  studio.meetingPointsCount > 0
                    ? `${studio.meetingPointsCount} point(s)`
                    : 'Meeting point required',
                section: 'logistics' as const,
              },
              {
                id: 'content',
                label: 'Highlights',
                done: sectionStatus.content === 'ready',
                detail:
                  studio.highlights.length >= 3
                    ? `${studio.highlights.length} highlights`
                    : `${studio.highlights.length}/3 required`,
                section: 'content' as const,
              },
              {
                id: 'quality',
                label: 'Quality',
                done: sectionStatus.quality === 'ready',
                detail: studio.blockers.length
                  ? `${studio.blockers.length} blocker(s)`
                  : studio.warnings.length
                    ? `${studio.warnings.length} warning(s)`
                    : 'All clear',
                section: 'quality' as const,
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
                    onClick={() => setActiveSection(item.section)}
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
