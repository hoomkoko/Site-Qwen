'use client';

import Link from 'next/link';
import { useActionState, useMemo, useRef, useState } from 'react';

import {
  createTourStudioAction,
  type StudioMutationState,
  updateTourStudioAction,
} from '@/app/(protected)/catalog/actions';
import { StatusBadge } from '@/components/shell/status-badge';
import {
  PublishReadinessPanel,
  ValidationSummaryPanel,
} from '@/components/workspace/control-plane-primitives';
import type { ColumnDef, RowData } from '@/components/workspace/inline-repeater-table';
import { InlineRepeaterTable } from '@/components/workspace/inline-repeater-table';
import {
  LanguageCoverageMatrix,
  type LanguageCoverage,
} from '@/components/workspace/language-coverage-matrix';
import {
  SectionCollapseShell,
  type SectionStatus,
} from '@/components/workspace/section-collapse-shell';
import { TagChipInput } from '@/components/workspace/tag-chip-input';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';
import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: StudioMutationState = { status: 'idle', message: '' };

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

function joinQuestions(value: SuperAdminTourStudio['bookingQuestions']) {
  return value
    .map((item) => `${item.question} | ${item.required ? 'required' : 'optional'}`)
    .join('\n');
}

function joinAddons(value: SuperAdminTourStudio['addons']) {
  return value
    .map((item) => `${item.label} | ${item.price} | ${item.perPerson ? 'per-person' : 'one-time'}`)
    .join('\n');
}

function joinFaqs(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => {
          const record = asRecord(item);
          const question = record ? asString(record.question) : '';
          const answer = record ? asString(record.answer) : '';
          return question && answer ? `${question} | ${answer}` : '';
        })
        .filter(Boolean)
        .join('\n')
    : '';
}

function joinMeetingPoints(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => {
          const record = asRecord(item);
          if (!record) return '';
          return [record.address, record.instructions, record.lat ?? '', record.lng ?? '']
            .map((part) => String(part ?? '').trim())
            .join(' | ');
        })
        .filter(Boolean)
        .join('\n')
    : '';
}

function joinItinerary(value: SuperAdminTourStudio['itineraryDraft']) {
  return value
    .map((item) =>
      [item.title, item.description, item.duration, item.type, item.lat ?? '', item.lng ?? '']
        .map((part) => String(part ?? '').trim())
        .join(' | ')
    )
    .join('\n');
}

function toDateValue(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}

function issues(messages: string[], severity: 'blocker' | 'warning') {
  return messages.map((message, index) => ({ id: `${severity}-${index}`, message, severity }));
}

const sections = [
  ['basics', 'Identity'],
  ['taxonomy', 'Classification'],
  ['media', 'Media'],
  ['commercials', 'Pricing'],
  ['logistics', 'Logistics'],
  ['content', 'Content'],
  ['quality', 'Quality'],
  ['preview', 'Preview'],
  ['seo', 'SEO'],
  ['publish', 'Publish'],
] as const;

const BOOKING_QUESTION_COLS: ColumnDef[] = [
  { key: 'question', label: 'Question', type: 'text', required: true },
  {
    key: 'required',
    label: 'Required',
    type: 'select',
    options: [
      { value: 'required', label: 'Required' },
      { value: 'optional', label: 'Optional' },
    ],
    width: '110px',
  },
];

const TOUR_ADDON_COLS: ColumnDef[] = [
  { key: 'label', label: 'Label', type: 'text', required: true, placeholder: 'Add-on name' },
  { key: 'price', label: 'Price', type: 'number', min: 0, step: 0.01, width: '90px' },
  {
    key: 'perPerson',
    label: 'Billing',
    type: 'select',
    options: [
      { value: 'per-person', label: 'Per person' },
      { value: 'one-time', label: 'One-time' },
    ],
    width: '110px',
  },
];

function toBookingQuestionRows(value: SuperAdminTourStudio['bookingQuestions']): RowData[] {
  return value.map((q) => ({
    question: q.question,
    required: q.required ? 'required' : 'optional',
  }));
}

function toTourAddonRows(value: SuperAdminTourStudio['addons']): RowData[] {
  return value.map((a) => ({
    label: a.label,
    price: a.price,
    perPerson: a.perPerson ? 'per-person' : 'one-time',
  }));
}

export function TourStudioEditorForm({ studio }: { studio: SuperAdminTourStudio }) {
  const isCreate = !studio.tour.id;
  const [state, formAction] = useActionState(
    isCreate ? createTourStudioAction : updateTourStudioAction,
    initialState
  );
  const [activeSection, setActiveSection] = useState<(typeof sections)[number][0]>('basics');
  const [isDirty, setIsDirty] = useState(false);
  const { confirmDiscard } = useUnsavedChangesGuard(isDirty);
  const formRef = useRef<HTMLFormElement>(null);
  const [bookingQuestionRows, setBookingQuestionRows] = useState<RowData[]>(() =>
    toBookingQuestionRows(studio.bookingQuestions)
  );
  const [tourAddonRows, setTourAddonRows] = useState<RowData[]>(() =>
    toTourAddonRows(studio.addons)
  );

  const tourContent = asRecord(studio.tourContent);
  const admin = asRecord(tourContent?.admin);
  const adminFlags = asRecord(admin?.flags);
  const taxonomy = asRecord(tourContent?.taxonomy);
  const media = asRecord(tourContent?.media);
  const summary = asRecord(tourContent?.summary);
  const aboutActivity = asRecord(tourContent?.aboutActivity);
  const importantDetails = asRecord(tourContent?.important);
  const policies = asRecord(tourContent?.policies);
  const seo = asRecord(tourContent?.seo);
  const guideInfo = asRecord(studio.guideInfo);
  const supportedLangs = Array.isArray(guideInfo?.supportedLangs) ? guideInfo.supportedLangs : [];
  const meetingInfo = asRecord(studio.meetingInfo);

  // Tag chip state
  const [tagValues, setTagValues] = useState<Record<string, string[]>>(() => ({
    tags: asStringList(taxonomy?.tags),
    audienceTags: asStringList(taxonomy?.audienceTags),
    travelStyleTags: asStringList(taxonomy?.travelStyleTags),
    seasonalityTags: asStringList(taxonomy?.seasonalityTags),
    activityBadges: asStringList(taxonomy?.activityBadges),
  }));

  // Language coverage state
  const [langCoverage, setLangCoverage] = useState<LanguageCoverage[]>(() => {
    const rows = new Map<string, LanguageCoverage>();
    const process = (langs: unknown, mode: 'inPerson' | 'audio' | 'written') => {
      if (!Array.isArray(langs)) return;
      langs.forEach((item) => {
        const rec = asRecord(item);
        const lang = rec ? asString(rec.language) : typeof item === 'string' ? item : '';
        if (!lang) return;
        const existing = rows.get(lang) ?? {
          language: lang,
          inPerson: false,
          audio: false,
          written: false,
        };
        rows.set(lang, { ...existing, [mode]: true });
      });
    };
    // supportedLangs is the merged array from server
    supportedLangs.forEach((item) => {
      const rec = asRecord(item);
      if (!rec) return;
      const lang = asString(rec.language);
      if (!lang) return;
      rows.set(lang, {
        language: lang,
        inPerson: asBoolean(rec.inPerson),
        audio: asBoolean(rec.audio),
        written: asBoolean(rec.written),
      });
    });
    return [...rows.values()];
  });

  const sectionStatus = useMemo(
    () => ({
      basics: !studio.tour.title || !studio.status ? 'blocked' : 'ready',
      taxonomy: studio.categoryId && studio.locationId ? 'ready' : 'watch',
      media: studio.heroImage ? 'ready' : 'blocked',
      commercials: studio.price > 0 && studio.options.length > 0 ? 'ready' : 'watch',
      logistics: studio.meetingPointsCount > 0 ? 'ready' : 'watch',
      content: studio.highlights.length >= 3 ? 'ready' : 'watch',
      quality: studio.blockers.length ? 'blocked' : studio.warnings.length ? 'watch' : 'ready',
      preview: studio.previewSurfaces.length ? 'ready' : 'watch',
      seo: asString(seo?.metaTitle) ? 'ready' : 'watch',
      publish: studio.blockers.length ? 'blocked' : 'ready',
    }),
    [studio, seo]
  );

  const readySectionCount = useMemo(
    () => Object.values(sectionStatus).filter((s) => s === 'ready').length,
    [sectionStatus]
  );

  return (
    <form
      ref={formRef}
      action={formAction}
      className="studio-form studio-guided-form"
      onChange={() => setIsDirty(true)}
      onSubmit={() => setIsDirty(false)}
    >
      {!isCreate ? <input type="hidden" name="tourId" value={studio.tour.id} /> : null}

      <header className="studio-guided-form-header">
        <div>
          <span className="panel-kicker">Tour Studio</span>
          <h2>{isCreate ? 'Create draft tour' : 'Guided tour authoring'}</h2>
          <p className="field-hint">
            Work section-by-section, then publish only when blockers are clear.
          </p>
        </div>
        <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
      </header>

      <nav className="studio-section-nav-inline" aria-label="Tour sections">
        {sections.map(([id, label]) => (
          <a
            key={id}
            href={`#tour-${id}`}
            className="studio-section-nav-link"
            data-active={activeSection === id ? 'true' : 'false'}
            onClick={(event) => {
              event.preventDefault();
              setActiveSection(id);
              // Open the section via custom event if SectionCollapseShell is used
              const el = document.getElementById(`tour-${id}`);
              el?.dispatchEvent(new Event('section:open'));
              el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <span>{label}</span>
            <StatusBadge tone={sectionStatus[id]}>{sectionStatus[id]}</StatusBadge>
          </a>
        ))}
        <span className="studio-nav-completion">
          {readySectionCount}/{sections.length} ready
        </span>
      </nav>

      <SectionCollapseShell
        id="tour-basics"
        title="Identity"
        status={sectionStatus.basics as SectionStatus}
      >
        <p className="studio-section-desc">Define identity and lifecycle metadata.</p>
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
        <ValidationSummaryPanel
          title="Basics validation"
          issues={[...(!studio.slug ? issues(['Slug is still missing.'], 'warning') : [])]}
        />
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-taxonomy"
        title="Classification"
        status={sectionStatus.taxonomy as SectionStatus}
      >
        <p className="studio-section-desc">Set discovery and catalog classification posture.</p>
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
          <div className="field field-span-full">
            <span className="field-label">Tags</span>
            <TagChipInput
              name="tags"
              value={tagValues.tags}
              onChange={(vals) => setTagValues((prev) => ({ ...prev, tags: vals }))}
              allowFreeEntry
            />
          </div>
          <div className="field">
            <span className="field-label">Audience tags</span>
            <TagChipInput
              name="audienceTags"
              value={tagValues.audienceTags}
              onChange={(vals) => setTagValues((prev) => ({ ...prev, audienceTags: vals }))}
              allowFreeEntry
            />
          </div>
          <div className="field">
            <span className="field-label">Travel style tags</span>
            <TagChipInput
              name="travelStyleTags"
              value={tagValues.travelStyleTags}
              onChange={(vals) => setTagValues((prev) => ({ ...prev, travelStyleTags: vals }))}
              allowFreeEntry
            />
          </div>
          <div className="field">
            <span className="field-label">Seasonality tags</span>
            <TagChipInput
              name="seasonalityTags"
              value={tagValues.seasonalityTags}
              onChange={(vals) => setTagValues((prev) => ({ ...prev, seasonalityTags: vals }))}
              allowFreeEntry
            />
          </div>
          <div className="field">
            <span className="field-label">Activity badges</span>
            <TagChipInput
              name="activityBadges"
              value={tagValues.activityBadges}
              onChange={(vals) => setTagValues((prev) => ({ ...prev, activityBadges: vals }))}
              allowFreeEntry
            />
          </div>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-media"
        title="Media"
        status={sectionStatus.media as SectionStatus}
      >
        <p className="studio-section-desc">Control hero and gallery quality.</p>
        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Hero URL</span>
            <input type="url" name="mainImage" defaultValue={studio.heroImage ?? ''} />
          </label>
          <label className="field field-span-full">
            <span>Gallery URLs</span>
            <textarea name="gallery" rows={4} defaultValue={joinLines(studio.gallery)} />
          </label>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-commercials"
        title="Pricing"
        status={sectionStatus.commercials as SectionStatus}
      >
        <p className="studio-section-desc">Set pricing posture and option linkage context.</p>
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
          <div className="field field-span-full">
            <span className="field-label">Booking questions</span>
            <InlineRepeaterTable
              name="bookingQuestions"
              value={bookingQuestionRows}
              onChange={(rows) => {
                setBookingQuestionRows(rows);
                setIsDirty(true);
              }}
              columns={BOOKING_QUESTION_COLS}
              addLabel="Add question"
              emptyMessage="No booking questions."
            />
          </div>
          <div className="field field-span-full">
            <span className="field-label">Add-ons</span>
            <InlineRepeaterTable
              name="addons"
              value={tourAddonRows}
              onChange={(rows) => {
                setTourAddonRows(rows);
                setIsDirty(true);
              }}
              columns={TOUR_ADDON_COLS}
              addLabel="Add add-on"
              emptyMessage="No add-ons."
            />
          </div>
        </div>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-logistics"
        title="Logistics"
        status={sectionStatus.logistics as SectionStatus}
      >
        <p className="studio-section-desc">Control meeting, pickup, guide, and route posture.</p>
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
          <div className="field field-span-full">
            <span className="field-label">Language coverage</span>
            <LanguageCoverageMatrix
              nameInPerson="guideLanguages"
              nameAudio="audioGuideLanguages"
              nameWritten="writtenGuideLanguages"
              value={langCoverage}
              onChange={(rows) => {
                setLangCoverage(rows);
                setIsDirty(true);
              }}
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
          <label className="field field-span-full">
            <span>Meeting points</span>
            <textarea
              name="meetingPoints"
              rows={4}
              defaultValue={joinMeetingPoints(meetingInfo?.meetingPoints)}
            />
          </label>
          <label className="field field-span-full">
            <span>Itinerary entries</span>
            <textarea
              name="itineraryEntries"
              rows={5}
              defaultValue={joinItinerary(studio.itineraryDraft)}
            />
          </label>
        </div>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-content"
        title="Content"
        status={sectionStatus.content as SectionStatus}
      >
        <p className="studio-section-desc">
          Compose public narrative, trust cues, and policy-facing copy.
        </p>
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
          <label className="field field-span-full">
            <span>FAQ entries</span>
            <textarea name="faqEntries" rows={4} defaultValue={joinFaqs(tourContent?.faqs)} />
          </label>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-quality"
        title="Quality"
        status={sectionStatus.quality as SectionStatus}
      >
        <p className="studio-section-desc">Review policy details and clear blockers.</p>
        <div className="studio-form-grid">
          <label className="field field-span-full">
            <span>Cancellation details</span>
            <textarea
              name="cancellationDetails"
              rows={3}
              defaultValue={asString(policies?.cancellationDetails)}
            />
          </label>
          <label className="field field-span-full">
            <span>Refund policy</span>
            <textarea
              name="refundPolicy"
              rows={3}
              defaultValue={asString(policies?.refundPolicy)}
            />
          </label>
          <label className="field field-span-full">
            <span>Weather policy</span>
            <textarea
              name="weatherPolicy"
              rows={3}
              defaultValue={asString(policies?.weatherPolicy)}
            />
          </label>
          <label className="field field-span-full">
            <span>Child policy</span>
            <textarea name="childPolicy" rows={3} defaultValue={asString(policies?.childPolicy)} />
          </label>
          <label className="field field-span-full">
            <span>ID and document rules</span>
            <textarea
              name="idDocumentRules"
              rows={3}
              defaultValue={asString(policies?.idDocumentRules)}
            />
          </label>
          <label className="field field-span-full">
            <span>Safety notes</span>
            <textarea name="safetyNotes" rows={3} defaultValue={asString(policies?.safetyNotes)} />
          </label>
        </div>
        <ValidationSummaryPanel
          title="Quality findings"
          issues={[...issues(studio.blockers, 'blocker'), ...issues(studio.warnings, 'warning')]}
        />
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-preview"
        title="Preview"
        status={sectionStatus.preview as SectionStatus}
      >
        <p className="studio-section-desc">Operator and customer-facing summary snapshot.</p>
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
      </SectionCollapseShell>

      <SectionCollapseShell
        id="tour-publish"
        title="Publish"
        status={sectionStatus.publish as SectionStatus}
      >
        <p className="studio-section-desc">Finalize metadata and move into release governance.</p>
        <div className="studio-form-grid">
          <label className="field">
            <span>Meta title</span>
            <input type="text" name="metaTitle" defaultValue={asString(seo?.metaTitle)} />
          </label>
          <label className="field">
            <span>Meta description</span>
            <textarea
              name="metaDescription"
              rows={3}
              defaultValue={asString(seo?.metaDescription)}
            />
          </label>
          <label className="field">
            <span>Canonical slug</span>
            <input type="text" name="canonicalSlug" defaultValue={asString(seo?.canonicalSlug)} />
          </label>
          <label className="field">
            <span>OG image URL</span>
            <input type="url" name="ogImage" defaultValue={asString(seo?.ogImage)} />
          </label>
          <label className="field field-span-full">
            <span>Schema preview JSON</span>
            <textarea name="schemaPreview" rows={4} defaultValue={asString(seo?.schemaPreview)} />
          </label>
          <label className="field field-span-full">
            <span>Search snippet preview</span>
            <textarea name="searchSnippet" rows={3} defaultValue={asString(seo?.searchSnippet)} />
          </label>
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
                <Link
                  href={`/catalog/tours/${studio.tour.id}/preview`}
                  className="control-secondary-link"
                >
                  Preview
                </Link>
              ) : null}
              <Link href="/governance/releases" className="control-secondary-link">
                Release queue
              </Link>
            </>
          }
        />
      </SectionCollapseShell>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="sticky-action-bar">
        <div>
          <strong>
            {isCreate ? 'Create draft and continue in studio' : 'Save changes safely'}
          </strong>
          <span>
            {studio.blockers.length
              ? `${studio.blockers.length} blocker(s) remain.`
              : `${studio.warnings.length} warning(s) remain.`}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          <Link
            href="/catalog/tours"
            className="control-secondary-link"
            onClick={(e) => {
              if (!confirmDiscard()) e.preventDefault();
            }}
          >
            Back to tours
          </Link>
          <StudioSubmitButton
            idleLabel={isCreate ? 'Create draft tour' : 'Save studio changes'}
            pendingLabel={isCreate ? 'Creating draft...' : 'Saving changes...'}
          />
        </div>
      </div>
    </form>
  );
}
