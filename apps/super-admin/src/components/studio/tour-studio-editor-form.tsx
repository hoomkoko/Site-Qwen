'use client';

import { useActionState } from 'react';
import Link from 'next/link';

import type { SuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import {
  createTourStudioAction,
  type StudioMutationState,
  updateTourStudioAction,
} from '@/app/(protected)/catalog/actions';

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

export function TourStudioEditorForm({ studio }: { studio: SuperAdminTourStudio }) {
  const isCreate = !studio.tour.id;
  const [state, formAction] = useActionState(
    isCreate ? createTourStudioAction : updateTourStudioAction,
    initialState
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

  return (
    <form action={formAction} className="studio-form">
      {!isCreate ? <input type="hidden" name="tourId" value={studio.tour.id} /> : null}

      <div className="panel-head">
        <div>
          <span className="panel-kicker">Edit</span>
          <h2>{isCreate ? 'Create a new tour draft' : 'Tour authoring controls'}</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <div className="field-group field-span-full">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Basics</span>
              <h2>Identity and taxonomy</h2>
            </div>
          </div>
          <div className="studio-form-grid">
            <label className="field">
              <span>Public title</span>
              <input type="text" name="title" defaultValue={studio.tour.title} required />
            </label>
            <label className="field">
              <span>Internal title</span>
              <input
                type="text"
                name="internalTitle"
                defaultValue={asString(admin?.internalTitle)}
              />
            </label>
            <label className="field">
              <span>Subtitle</span>
              <input type="text" name="subtitle" defaultValue={studio.subtitle ?? ''} />
            </label>
            <label className="field">
              <span>Slug</span>
              <input type="text" name="slug" defaultValue={studio.slug ?? ''} />
            </label>
            <label className="field">
              <span>Reference code</span>
              <input
                type="text"
                name="referenceCode"
                defaultValue={asString(admin?.referenceCode)}
              />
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
                {studio.categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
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
              <span>Location</span>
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
              <span>Experience level</span>
              <input
                type="text"
                name="experienceLevel"
                defaultValue={asString(taxonomy?.experienceLevel)}
              />
            </label>
            <label className="field field-span-full">
              <span>Tags</span>
              <textarea
                name="tags"
                rows={3}
                defaultValue={joinLines(asStringList(taxonomy?.tags))}
              />
            </label>
            <label className="field">
              <span>Audience tags</span>
              <textarea
                name="audienceTags"
                rows={3}
                defaultValue={joinLines(asStringList(taxonomy?.audienceTags))}
              />
            </label>
            <label className="field">
              <span>Travel style tags</span>
              <textarea
                name="travelStyleTags"
                rows={3}
                defaultValue={joinLines(asStringList(taxonomy?.travelStyleTags))}
              />
            </label>
            <label className="field">
              <span>Seasonality tags</span>
              <textarea
                name="seasonalityTags"
                rows={3}
                defaultValue={joinLines(asStringList(taxonomy?.seasonalityTags))}
              />
            </label>
            <label className="field">
              <span>Activity badges</span>
              <textarea
                name="activityBadges"
                rows={3}
                defaultValue={joinLines(asStringList(taxonomy?.activityBadges))}
              />
            </label>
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
              <span>Featured in merchandising</span>
            </label>
            <label className="studio-checkbox">
              <input
                type="checkbox"
                name="isPrivate"
                defaultChecked={asBoolean(adminFlags?.private)}
              />
              <span>Private inventory</span>
            </label>
            <label className="studio-checkbox">
              <input type="checkbox" name="isGroupPackage" defaultChecked={studio.isGroupPackage} />
              <span>Group or package pricing</span>
            </label>
            <label className="studio-checkbox">
              <input type="checkbox" name="isCombo" defaultChecked={asBoolean(adminFlags?.combo)} />
              <span>Combo experience</span>
            </label>
          </div>
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Media</span>
              <h2>Assets and public summary</h2>
            </div>
          </div>
          <div className="studio-form-grid">
            <label className="field field-span-full">
              <span>Hero image URL</span>
              <input type="url" name="mainImage" defaultValue={studio.heroImage ?? ''} />
            </label>
            <label className="field field-span-full">
              <span>Gallery URLs</span>
              <textarea
                name="gallery"
                rows={4}
                defaultValue={joinLines(studio.gallery)}
                placeholder="One asset URL per line"
              />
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
              <span>Media quality notes</span>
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
              <span>Vertical video URL</span>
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
              <textarea
                name="highlights"
                rows={4}
                defaultValue={joinLines(studio.highlights)}
                placeholder="One highlight per line"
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
        </div>

        <div className="field-group">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Booking</span>
              <h2>Pricing, guide, and logistics</h2>
            </div>
          </div>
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
                step="1"
                min="1"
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
              <input
                type="text"
                name="pickupLabel"
                defaultValue={asString(aboutActivity?.pickup)}
              />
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
              <input
                type="text"
                name="guideMode"
                defaultValue={asString(guideInfo?.inPersonType)}
              />
            </label>
            <label className="field">
              <span>Guide notes</span>
              <textarea name="guideNotes" rows={3} defaultValue={asString(guideInfo?.notes)} />
            </label>
            <label className="field">
              <span>Guide languages</span>
              <textarea
                name="guideLanguages"
                rows={4}
                defaultValue={joinSupportedLangs(supportedLangs, 'inPerson')}
              />
            </label>
            <label className="field">
              <span>Audio guide languages</span>
              <textarea
                name="audioGuideLanguages"
                rows={4}
                defaultValue={joinSupportedLangs(supportedLangs, 'audio')}
              />
            </label>
            <label className="field">
              <span>Written guide languages</span>
              <textarea
                name="writtenGuideLanguages"
                rows={4}
                defaultValue={joinSupportedLangs(supportedLangs, 'written')}
              />
            </label>
            <label className="field field-span-full">
              <span>Booking questions</span>
              <textarea
                name="bookingQuestions"
                rows={4}
                defaultValue={joinQuestions(studio.bookingQuestions)}
                placeholder="Question | required|optional"
              />
            </label>
            <label className="field field-span-full">
              <span>Add-ons</span>
              <textarea
                name="addons"
                rows={4}
                defaultValue={joinAddons(studio.addons)}
                placeholder="Label | Price | per-person|one-time"
              />
            </label>
          </div>
          <div className="studio-checkbox-grid">
            <label className="studio-checkbox">
              <input
                type="checkbox"
                name="reserveNowPayLater"
                defaultChecked={asBoolean(aboutActivity?.reserveNowPayLater)}
              />
              <span>Reserve now, pay later</span>
            </label>
            <label className="studio-checkbox">
              <input type="checkbox" checked={studio.options.length > 0} readOnly />
              <span>{studio.options.length} options connected</span>
            </label>
          </div>
          {!isCreate ? (
            <div className="inspector-actions">
              <Link
                href={`/catalog/options?tour=${studio.tour.id}`}
                className="control-secondary-link"
              >
                Open options studio
              </Link>
              <Link
                href={`/catalog/tours/${studio.tour.id}/preview`}
                className="control-secondary-link"
              >
                Open preview
              </Link>
            </div>
          ) : null}
        </div>

        <div className="field-group field-span-full">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Operations</span>
              <h2>Itinerary, meeting, and SEO</h2>
            </div>
          </div>
          <div className="studio-form-grid">
            <label className="field field-span-full">
              <span>Itinerary entries</span>
              <textarea
                name="itineraryEntries"
                rows={5}
                defaultValue={joinItinerary(studio.itineraryDraft)}
                placeholder="Title | Description | Duration | Type | Lat | Lng"
              />
            </label>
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
                placeholder="Address | Instructions | Lat | Lng"
              />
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
              <textarea
                name="childPolicy"
                rows={3}
                defaultValue={asString(policies?.childPolicy)}
              />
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
              <textarea
                name="safetyNotes"
                rows={3}
                defaultValue={asString(policies?.safetyNotes)}
              />
            </label>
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
            <label className="field">
              <span>Start date</span>
              <input type="date" name="startDate" defaultValue={toDateValue(studio.startDate)} />
            </label>
            <label className="field">
              <span>End date</span>
              <input type="date" name="endDate" defaultValue={toDateValue(studio.endDate)} />
            </label>
            <label className="field field-span-full">
              <span>FAQ entries</span>
              <textarea
                name="faqEntries"
                rows={4}
                defaultValue={joinFaqs(tourContent?.faqs)}
                placeholder="Question | Answer"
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
              <span>Custom pickup allowed</span>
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
        </div>
      </div>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="sticky-action-bar">
        <div>
          <strong>
            {isCreate ? 'Start the draft workspace' : 'Keep the release package safe'}
          </strong>
          <span>
            {isCreate
              ? 'The first save creates the draft tour and opens its dedicated studio route.'
              : `${studio.blockers.length} blockers and ${studio.warnings.length} warnings are still visible in the QA rail.`}
          </span>
        </div>
        <div className="sticky-action-bar-actions">
          <Link href="/catalog/tours" className="control-secondary-link">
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
