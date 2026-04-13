'use client';

import { useActionState } from 'react';

import type { HomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';
import {
  type HomepageMutationState,
  saveHomepageDraftAction,
} from '@/app/(protected)/merchandising/actions';

import { StudioSubmitButton } from './studio-submit-button';

const initialState: HomepageMutationState = {
  status: 'idle',
  message: '',
};

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asStringList(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((item) => item.length > 0)
    : [];
}

function asBoolean(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback;
}

function asNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function joinOverrideLines(value: unknown) {
  if (!Array.isArray(value)) {
    return '';
  }

  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => Boolean(item))
    .map((item) => {
      const tourId = typeof item.tourId === 'string' ? item.tourId.trim() : '';
      if (!tourId) {
        return null;
      }

      const include = asStringList(item.includeTourIds).join(',');
      const exclude = asStringList(item.excludeTourIds).join(',');
      return `${tourId}|include=${include}|exclude=${exclude}`;
    })
    .filter((line): line is string => Boolean(line))
    .join('\n');
}

export function HomepageControlForm({ workspace }: { workspace: HomepageMerchandisingWorkspace }) {
  const [state, formAction] = useActionState(saveHomepageDraftAction, initialState);
  const similarRules = asRecord(workspace.homepage.draftSnapshot?.similarExperienceRules);
  const strategyRaw = typeof similarRules?.strategy === 'string' ? similarRules.strategy : null;
  const fallbackModeRaw =
    typeof similarRules?.fallbackMode === 'string' ? similarRules.fallbackMode : null;
  const similarStrategy =
    strategyRaw === 'similarity-first' || strategyRaw === 'cross-sell' ? strategyRaw : 'balanced';
  const similarFallbackMode =
    fallbackModeRaw === 'most-booked' || fallbackModeRaw === 'manual'
      ? fallbackModeRaw
      : 'top-rated';
  const similarManualTourIds = asStringList(similarRules?.manualTourIds).join('\n');
  const similarOverrideRules = joinOverrideLines(similarRules?.overrides);

  return (
    <form action={formAction} className="studio-form">
      <div className="panel-head">
        <div>
          <span className="panel-kicker">Homepage draft</span>
          <h2>Merchandising controls</h2>
        </div>
      </div>

      <div className="studio-form-grid">
        <label className="field">
          <span>Hero title</span>
          <input type="text" name="heroTitle" defaultValue={workspace.draftHero.title} required />
        </label>

        <label className="field">
          <span>Hero subtitle</span>
          <input type="text" name="heroSubtitle" defaultValue={workspace.draftHero.subtitle} />
        </label>

        <label className="field">
          <span>Hero mode</span>
          <select name="imageMode" defaultValue={workspace.draftHero.imageMode}>
            <option value="category">Category rotation</option>
            <option value="custom">Custom image set</option>
            <option value="video">Video hero</option>
          </select>
        </label>

        <label className="field">
          <span>Gallery category</span>
          <input
            type="text"
            name="galleryCategory"
            defaultValue={workspace.draftHero.galleryCategory}
          />
        </label>

        <label className="field">
          <span>Preview state</span>
          <select name="previewState" defaultValue={workspace.draftHero.previewState ?? 'live'}>
            <option value="live">Live</option>
            <option value="draft">Draft</option>
          </select>
        </label>

        <label className="field field-span-full">
          <span>Hero video URL</span>
          <input type="text" name="videoUrl" defaultValue={workspace.draftHero.videoUrl ?? ''} />
        </label>

        <label className="field field-span-full">
          <span>Custom image URLs</span>
          <textarea
            name="imageUrls"
            rows={4}
            defaultValue={workspace.draftHero.imageUrls.join('\n')}
            placeholder="One absolute URL per line"
          />
        </label>

        <label className="field">
          <span>Meta title</span>
          <input type="text" name="metaTitle" defaultValue={workspace.draftHero.metaTitle ?? ''} />
        </label>

        <label className="field field-span-full">
          <span>Meta description</span>
          <textarea
            name="metaDescription"
            rows={3}
            defaultValue={workspace.draftHero.metaDescription ?? ''}
          />
        </label>
      </div>

      <div className="studio-grid-two merchandising-selection-block">
        <section className="selection-section">
          <div className="selection-section-head">
            <span className="inspector-label">Featured tours</span>
            <p className="field-hint">
              Choose the tours that deserve homepage discovery placement in the next publish.
            </p>
          </div>

          <div className="selection-grid">
            {workspace.featuredTourCandidates.map((tour) => (
              <label key={tour.id} className="selection-card">
                <input
                  type="checkbox"
                  name="featuredTourIds"
                  value={tour.id}
                  defaultChecked={tour.isSelected}
                />
                <div>
                  <strong>{tour.title}</strong>
                  <span>
                    {tour.city} · {tour.category}
                  </span>
                  <small>
                    {tour.lifecycle} · {tour.optionsCount} options · {tour.priceBand}
                  </small>
                </div>
              </label>
            ))}
          </div>
        </section>

        <section className="selection-section">
          <div className="selection-section-head">
            <span className="inspector-label">Featured reviews</span>
            <p className="field-hint">
              Keep social proof curated with high-trust reviews and clean tour pairing.
            </p>
          </div>

          <div className="selection-grid">
            {workspace.featuredReviewCandidates.map((review) => (
              <label key={review.id} className="selection-card">
                <input
                  type="checkbox"
                  name="featuredReviewIds"
                  value={review.id}
                  defaultChecked={review.isSelected}
                />
                <div>
                  <strong>{review.userName}</strong>
                  <span>
                    {review.tourTitle} · {review.rating}/5
                  </span>
                  <small>
                    {review.sourceLabel} · {review.createdLabel}
                  </small>
                  <small>{review.excerpt}</small>
                </div>
              </label>
            ))}
          </div>
        </section>
      </div>

      <section className="selection-section">
        <div className="selection-section-head">
          <span className="inspector-label">Visible destinations</span>
          <p className="field-hint">
            The existing destination order is preserved; use visibility to shape the homepage map.
          </p>
        </div>

        {workspace.destinations.map((destination) => (
          <input
            key={`order-${destination.id}`}
            type="hidden"
            name="destinationOrderIds"
            value={destination.id}
          />
        ))}

        <div className="selection-grid selection-grid-compact">
          {workspace.destinations.map((destination) => (
            <label key={destination.id} className="selection-card">
              <input
                type="checkbox"
                name="visibleDestinationIds"
                value={destination.id}
                defaultChecked={destination.isVisible}
              />
              <div>
                <strong>{destination.name}</strong>
                <span>/{destination.slug}</span>
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="selection-section">
        <div className="selection-section-head">
          <span className="inspector-label">Similar experience rules</span>
          <p className="field-hint">
            Author storefront recommendation logic and set explicit per-tour include/exclude
            overrides.
          </p>
        </div>

        <div className="studio-form-grid">
          <label className="field">
            <span>Strategy</span>
            <select name="similarStrategy" defaultValue={similarStrategy}>
              <option value="balanced">Balanced similarity</option>
              <option value="similarity-first">Similarity-first</option>
              <option value="cross-sell">Cross-sell expansion</option>
            </select>
          </label>

          <label className="field">
            <span>Fallback mode</span>
            <select name="similarFallbackMode" defaultValue={similarFallbackMode}>
              <option value="top-rated">Top rated</option>
              <option value="most-booked">Most booked</option>
              <option value="manual">Manual list</option>
            </select>
          </label>

          <label className="field">
            <span>Max items</span>
            <input
              type="number"
              name="similarMaxItems"
              min={1}
              max={12}
              defaultValue={asNumber(similarRules?.maxItems, 6)}
            />
          </label>

          <label className="field">
            <span>Minimum rating</span>
            <input
              type="number"
              name="similarMinRating"
              min={0}
              max={5}
              step="0.1"
              defaultValue={asNumber(similarRules?.minimumRating, 4)}
            />
          </label>

          <label className="field">
            <span>Price tolerance (%)</span>
            <input
              type="number"
              name="similarPriceTolerancePct"
              min={0}
              max={100}
              defaultValue={asNumber(similarRules?.priceTolerancePct, 35)}
            />
          </label>

          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="similarRequireSameCity"
              defaultChecked={asBoolean(similarRules?.requireSameCity, true)}
            />
            <span>Require same city</span>
          </label>

          <label className="studio-checkbox">
            <input
              type="checkbox"
              name="similarRequireSharedCategory"
              defaultChecked={asBoolean(similarRules?.requireSharedCategory, true)}
            />
            <span>Require shared category</span>
          </label>

          <label className="field field-span-full">
            <span>Manual tour ids</span>
            <textarea
              name="similarManualTourIds"
              rows={4}
              defaultValue={similarManualTourIds}
              placeholder="One tour id per line"
            />
          </label>

          <label className="field field-span-full">
            <span>Override rules</span>
            <textarea
              name="similarOverrideRules"
              rows={5}
              defaultValue={similarOverrideRules}
              placeholder="tourId|include=tourA,tourB|exclude=tourC"
            />
          </label>
        </div>
      </section>

      {state.status !== 'idle' ? (
        <p className={`form-alert form-alert-${state.status}`}>{state.message}</p>
      ) : null}

      <div className="inspector-actions">
        <StudioSubmitButton idleLabel="Save homepage draft" pendingLabel="Saving draft..." />
      </div>
    </form>
  );
}
