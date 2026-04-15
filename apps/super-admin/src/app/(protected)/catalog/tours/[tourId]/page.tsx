import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusBadge } from '@/components/shell/status-badge';
import { EditorSessionPresence } from '@/components/studio/editor-session-presence';
import {
  ControlPageHeader,
  ErrorState,
  SeverityBadge,
} from '@/components/workspace/control-plane-primitives';
import { updateTourReleaseAction } from '@/app/(protected)/catalog/actions';
import { TourStudioEditorForm } from '@/components/studio/tour-studio-editor-form';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

export default async function TourStudioPage({
  params,
  searchParams,
}: {
  params: Promise<{ tourId: string }>;
  searchParams: Promise<{ releaseStatus?: string; releaseMessage?: string }>;
}) {
  const { tourId } = await params;
  const feedback = await searchParams;
  const releaseFeedbackStatus =
    feedback.releaseStatus === 'success'
      ? 'success'
      : feedback.releaseStatus === 'error'
        ? 'error'
        : null;
  const releaseFeedbackMessage =
    typeof feedback.releaseMessage === 'string' && feedback.releaseMessage.trim().length > 0
      ? feedback.releaseMessage.trim()
      : null;

  const studio = await getSuperAdminTourStudio(tourId).catch((error) => {
    if (error instanceof AdminGatewayError) return error;
    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Tours / Studio"
          title="Tour editor"
          description="Tour data is currently unavailable."
        />
        <ErrorState title="Tour unavailable" description={studio.message} />
      </div>
    );
  }

  if (!studio) notFound();

  const mediaLibrary = await getMediaLibraryData().catch(() => null);
  const mediaAssets = mediaLibrary
    ? mediaLibrary.images
        .filter((img) => !img.isDeleted)
        .map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt,
          category: img.category,
          heroReady: img.heroReady,
          verticalReady: img.verticalReady,
        }))
    : undefined;

  const publishGateBlocked = studio.blockers.length > 0;

  return (
    <div className="workspace-page">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <ControlPageHeader
        eyebrow="Tours / Studio"
        title={studio.tour.title}
        description={studio.subtitle ?? 'Edit this tour using the sections below.'}
        meta={`${studio.tour.readinessScore}% readiness`}
        actions={
          <>
            <Link href="/catalog/tours" className="control-secondary-link">
              Back to tours
            </Link>
            <Link
              href={`/catalog/tours/${studio.tour.id}/preview`}
              className="control-secondary-link"
            >
              Preview
            </Link>
          </>
        }
      />

      {releaseFeedbackStatus && releaseFeedbackMessage && (
        <p className={`form-alert form-alert-${releaseFeedbackStatus}`}>{releaseFeedbackMessage}</p>
      )}

      {/* ── Status strip ──────────────────────────────────────────────────── */}
      <section className="filter-strip">
        <div className="tour-studio-header-meta">
          <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
          {studio.blockers.length > 0 && (
            <StatusBadge tone="blocked">{studio.blockers.length} blockers</StatusBadge>
          )}
          {studio.warnings.length > 0 && (
            <StatusBadge tone="watch">{studio.warnings.length} warnings</StatusBadge>
          )}
        </div>
      </section>

      {/* ── Studio layout ─────────────────────────────────────────────────── */}
      <section className="studio-shell">
        {/* Left section rail */}
        <aside className="studio-step-rail workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Sections</span>
              <h2>Editor rail</h2>
            </div>
          </div>
          <div className="studio-step-list">
            {[
              { id: 'basics', label: 'Basics', summary: 'Title, description, status, category' },
              { id: 'media', label: 'Media', summary: 'Hero image and gallery' },
              { id: 'itinerary', label: 'Itinerary', summary: 'Stops, duration, coordinates' },
              {
                id: 'meeting-point',
                label: 'Meeting Point',
                summary: 'Address, map, instructions',
              },
              {
                id: 'pricing',
                label: 'Pricing & Availability',
                summary: 'Price band, availability',
              },
              { id: 'options', label: 'Options', summary: 'Sellable options' },
              { id: 'preview', label: 'Preview', summary: 'PDP, cart, checkout' },
              {
                id: 'merchandising',
                label: 'Homepage & Merchandising',
                summary: 'Badges, placement',
              },
            ].map((step, index) => (
              <a key={step.id} href={`#section-${step.id}`} className="studio-step">
                <div className="studio-step-index">{index + 1}</div>
                <div className="studio-step-copy">
                  <strong>{step.label}</strong>
                  <span>{step.summary}</span>
                </div>
              </a>
            ))}
          </div>
        </aside>

        {/* Main canvas */}
        <div className="studio-canvas">
          <EditorSessionPresence
            entityType="Tour"
            entityId={studio.tour.id}
            entityLabel={studio.tour.title}
          />

          {/* 1. Basics */}
          <section id="section-basics" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">1 · Basics</span>
                <h2>Identity and status</h2>
              </div>
              <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.statusLabel}</StatusBadge>
            </div>

            <TourStudioEditorForm studio={studio} mediaAssets={mediaAssets} />

            <div className="studio-fact-grid">
              <div>
                <span>Slug</span>
                <strong>{studio.slug ?? 'Unavailable'}</strong>
              </div>
              <div>
                <span>Category</span>
                <strong>{studio.tour.category}</strong>
              </div>
              <div>
                <span>Location</span>
                <strong>{studio.tour.city}</strong>
              </div>
              <div>
                <span>Price band</span>
                <strong>{studio.tour.priceBand}</strong>
              </div>
            </div>

            {studio.subtitle ? (
              <p className="inspector-copy">{studio.subtitle}</p>
            ) : (
              <p className="inspector-copy inspector-copy-empty">
                Subtitle not set — add merchandising copy.
              </p>
            )}

            {studio.badges.length > 0 && (
              <div className="pill-row">
                {studio.badges.map((badge) => (
                  <span key={badge} className="filter-pill">
                    {badge}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 2. Media */}
          <section id="section-media" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">2 · Media</span>
                <h2>Hero image and gallery</h2>
              </div>
              <Link href="/content-media/library" className="panel-link">
                Media library
              </Link>
            </div>

            {studio.heroImage ? (
              <div className="studio-media-hero">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={studio.heroImage} alt={studio.tour.title} className="studio-hero-image" />
              </div>
            ) : (
              <div className="studio-placeholder">
                <SeverityBadge severity="warning">Missing hero image</SeverityBadge>
                <span>Assign a hero image to improve discoverability and conversion.</span>
              </div>
            )}

            {studio.gallery.length > 0 ? (
              <div className="studio-asset-strip">
                {studio.gallery.slice(0, 6).map((asset, index) => (
                  <div key={`${asset}-${index}`} className="studio-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset} alt={`${studio.tour.title} gallery ${index + 1}`} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="inspector-copy inspector-copy-empty">No gallery images added yet.</p>
            )}
          </section>

          {/* 3. Itinerary */}
          <section id="section-itinerary" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">3 · Itinerary</span>
                <h2>Stops and route</h2>
              </div>
            </div>

            {studio.itineraryStops.length > 0 ? (
              <ol className="studio-itinerary-list">
                {studio.itineraryStops.map((stop, index) => (
                  <li key={`stop-${index}`} className="studio-itinerary-stop">
                    <div className="studio-stop-index">{index + 1}</div>
                    <div className="studio-stop-copy">
                      <strong>{stop}</strong>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="studio-placeholder">
                <SeverityBadge severity="info">No itinerary stops</SeverityBadge>
                <span>Add structured stops to give customers a clear experience overview.</span>
              </div>
            )}

            <div className="studio-grid-two">
              <div>
                <span className="inspector-label">Highlights</span>
                <ul className="support-list">
                  {studio.tour.highlights.length > 0 ? (
                    studio.tour.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)
                  ) : (
                    <li className="inspector-copy-empty">No highlights added.</li>
                  )}
                </ul>
              </div>
              <div>
                <span className="inspector-label">Content package</span>
                <div className="studio-fact-stack">
                  <div>
                    <span>Description</span>
                    <strong>{studio.description ? 'Set' : 'Missing'}</strong>
                  </div>
                  <div>
                    <span>Includes</span>
                    <strong>{studio.includes.length} items</strong>
                  </div>
                  <div>
                    <span>Excludes</span>
                    <strong>{studio.excludes.length} items</strong>
                  </div>
                  <div>
                    <span>Important info</span>
                    <strong>{studio.importantInfo.length} items</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 4. Meeting Point */}
          <section id="section-meeting-point" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">4 · Meeting Point</span>
                <h2>Location and logistics</h2>
              </div>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Meeting mode</span>
                <strong>{studio.meetingMode}</strong>
              </div>
              <div>
                <span>Meeting points</span>
                <strong>{studio.meetingPointsCount}</strong>
              </div>
              <div>
                <span>Pickup summary</span>
                <strong>{studio.pickupSummary ?? 'Not configured'}</strong>
              </div>
              <div>
                <span>Guide languages</span>
                <strong>
                  {studio.guideLanguages.length > 0 ? studio.guideLanguages.join(', ') : 'Not set'}
                </strong>
              </div>
            </div>

            {studio.meetingPointsCount === 0 && (
              <div className="studio-placeholder">
                <SeverityBadge severity="warning">Meeting point not configured</SeverityBadge>
                <span>Add a meeting point so customers know where to show up.</span>
              </div>
            )}
          </section>

          {/* 5. Pricing & Availability */}
          <section id="section-pricing" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">5 · Pricing & Availability</span>
                <h2>Commercial overview</h2>
              </div>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Price band</span>
                <strong>{studio.tour.priceBand}</strong>
              </div>
              <div>
                <span>Options</span>
                <strong>{studio.options.length}</strong>
              </div>
              <div>
                <span>Booking questions</span>
                <strong>{studio.bookingQuestionsCount}</strong>
              </div>
              <div>
                <span>Add-ons</span>
                <strong>{studio.addonsCount}</strong>
              </div>
            </div>
          </section>

          {/* 6. Options */}
          <section id="section-options" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">6 · Options</span>
                <h2>Sellable option architecture</h2>
              </div>
              <Link href={`/catalog/options?tour=${studio.tour.id}`} className="panel-link">
                Open options studio
              </Link>
            </div>

            {studio.options.length > 0 ? (
              <div className="studio-card-grid">
                {studio.options.map((option) => (
                  <article key={option.id} className="option-summary-card">
                    <div className="option-summary-head">
                      <div>
                        <strong>{option.title}</strong>
                        <span>{option.priceLabel}</span>
                      </div>
                      <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
                    </div>

                    {option.merchandisingBadges.length > 0 && (
                      <div className="pill-row">
                        {option.merchandisingBadges.map((badge) => (
                          <span key={badge} className="filter-pill">
                            {badge}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="option-summary-facts">
                      <span>{option.scheduleSummary}</span>
                      <span>{option.languageSummary}</span>
                      <span>{option.meetingSummary}</span>
                    </div>

                    <Link
                      href={`/catalog/options?tour=${studio.tour.id}&option=${option.id}`}
                      className="control-secondary-link option-edit-link"
                    >
                      Edit option
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="studio-placeholder">
                <SeverityBadge severity="warning">No options configured</SeverityBadge>
                <span>Create at least one sellable option so this tour can be booked.</span>
                <Link
                  href={`/catalog/options?tour=${studio.tour.id}&create=1`}
                  className="control-primary-link"
                >
                  Add first option
                </Link>
              </div>
            )}
          </section>

          {/* 7. Preview */}
          <section id="section-preview" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">7 · Preview</span>
                <h2>Storefront preview</h2>
              </div>
              <Link
                href={`/catalog/tours/${studio.tour.id}/preview`}
                className="control-secondary-link"
              >
                Open full preview
              </Link>
            </div>

            <p className="inspector-copy">
              Open the preview workspace to check how this tour looks on PDP, in the cart, and at
              checkout. Use manual refresh to load the latest draft state.
            </p>

            {studio.warnings.length > 0 && (
              <div className="studio-warnings-list">
                <span className="inspector-label">Content warnings</span>
                <ul className="support-list">
                  {studio.warnings.map((warning) => (
                    <li key={warning} className="warning-item">
                      <SeverityBadge severity="warning">Warn</SeverityBadge>
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="inspector-actions">
              <Link
                href={`/catalog/tours/${studio.tour.id}/preview`}
                className="control-secondary-link"
              >
                PDP preview
              </Link>
            </div>
          </section>

          {/* 8. Homepage & Merchandising */}
          <section id="section-merchandising" className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">8 · Homepage & Merchandising</span>
                <h2>Placement and badges</h2>
              </div>
              <Link href="/merchandising/homepage" className="panel-link">
                Homepage editor
              </Link>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Badges</span>
                <strong>{studio.badges.length > 0 ? studio.badges.join(', ') : 'None'}</strong>
              </div>
              <div>
                <span>Preview surfaces</span>
                <strong>
                  {studio.previewSurfaces.length > 0 ? studio.previewSurfaces.join(', ') : 'None'}
                </strong>
              </div>
            </div>

            <p className="inspector-copy">
              Control this tour's feature eligibility, priority rank, and category placements from
              the homepage editor.
            </p>
          </section>

          {/* Publish actions */}
          <section className="workspace-panel studio-section studio-publish-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Publish</span>
                <h2>Save and publish</h2>
              </div>
            </div>

            {studio.blockers.length > 0 && (
              <div className="studio-soft-warnings">
                <span className="inspector-label">Soft warnings ({studio.blockers.length})</span>
                <ul className="support-list">
                  {studio.blockers.slice(0, 4).map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="studio-grid-two">
              <form action={updateTourReleaseAction} className="field-group">
                <input type="hidden" name="tourId" value={studio.tour.id} />
                <input type="hidden" name="action" value="submit" />
                <label className="field">
                  <span>Change note (optional)</span>
                  <input type="text" name="changeNote" placeholder="What changed in this update?" />
                </label>
                <button type="submit" className="control-secondary-link">
                  Save draft
                </button>
              </form>

              <form action={updateTourReleaseAction} className="field-group">
                <input type="hidden" name="tourId" value={studio.tour.id} />
                <input type="hidden" name="action" value="publish" />
                <label className="field">
                  <span>Publish note (optional)</span>
                  <input type="text" name="changeNote" placeholder="Why this is ready to go live" />
                </label>
                {publishGateBlocked && (
                  <p className="field-hint">
                    {studio.blockers.length} issue(s) found — publishing will show a soft warning.
                  </p>
                )}
                <button type="submit" className="control-primary-link">
                  Publish now
                </button>
              </form>
            </div>
          </section>
        </div>

        {/* Right utility sidebar */}
        <aside className="studio-sidebar workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">QA rail</span>
              <h2>{studio.tour.readinessScore}% ready</h2>
            </div>
            <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
          </div>

          <p className="inspector-copy">{studio.tour.nextAction}</p>

          <div className="inspector-section">
            <span className="inspector-label">Readiness checklist</span>
            <div className="readiness-grid">
              {studio.tour.readiness.map((item) => (
                <div key={item.label} className="readiness-cell">
                  <span>{item.label}</span>
                  <StatusBadge tone={item.state}>{item.state}</StatusBadge>
                </div>
              ))}
            </div>
          </div>

          {studio.blockers.length > 0 && (
            <div className="inspector-section">
              <span className="inspector-label">Issues ({studio.blockers.length})</span>
              <ul className="support-list">
                {studio.blockers.map((blocker) => (
                  <li key={blocker}>{blocker}</li>
                ))}
              </ul>
            </div>
          )}

          {studio.warnings.length > 0 && (
            <div className="inspector-section">
              <span className="inspector-label">Warnings</span>
              <ul className="support-list">
                {studio.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="inspector-section">
            <span className="inspector-label">Quick links</span>
            <div className="studio-sidebar-links">
              <Link
                href={`/catalog/options?tour=${studio.tour.id}`}
                className="control-secondary-link"
              >
                Options studio
              </Link>
              <Link
                href={`/catalog/tours/${studio.tour.id}/preview`}
                className="control-secondary-link"
              >
                Preview
              </Link>
              <Link href="/content-media/library" className="control-secondary-link">
                Media library
              </Link>
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
}
