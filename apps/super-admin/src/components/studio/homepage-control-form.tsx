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

function formatSimilarExperienceRules(
  rules: Array<{
    anchorTourId: string;
    recommendedTourIds: string[];
    note?: string | null;
  }>
) {
  return rules
    .map((rule) => {
      const base = `${rule.anchorTourId} => ${rule.recommendedTourIds.join(', ')}`;
      return rule.note?.trim().length ? `${base} | ${rule.note.trim()}` : base;
    })
    .join('\n');
}

export function HomepageControlForm({ workspace }: { workspace: HomepageMerchandisingWorkspace }) {
  const [state, formAction] = useActionState(saveHomepageDraftAction, initialState);
  const similarExperienceRules = formatSimilarExperienceRules(
    workspace.homepage.draftSnapshot?.similarExperienceRules ?? []
  );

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
            One rule per line:{' '}
            <code>anchorTourId =&gt; recommendedTourId1, recommendedTourId2 | optional note</code>
          </p>
        </div>
        <textarea
          name="similarExperienceRules"
          rows={6}
          defaultValue={similarExperienceRules}
          placeholder="tour-anchor-id => tour-related-1, tour-related-2 | Weekend upsell"
        />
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
