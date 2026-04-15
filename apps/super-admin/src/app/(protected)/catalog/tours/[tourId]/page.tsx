import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusBadge } from '@/components/shell/status-badge';
import { EditorSessionPresence } from '@/components/studio/editor-session-presence';
import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
import {
  applyCatalogVersionAction,
  createChannelMappingAction,
  deleteChannelMappingAction,
  updateChannelMappingAction,
  updateTourReleaseAction,
} from '@/app/(protected)/catalog/actions';
import { TourStudioEditorForm } from '@/components/studio/tour-studio-editor-form';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { getSuperAdminTourStudio } from '@/lib/super-admin-studio-data';
import { getMediaLibraryData } from '@/lib/super-admin-control-data';

function toneForChecklist(count: number, positiveTone: string) {
  return count ? positiveTone : 'watch';
}

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function compareSnapshots(before: unknown, after: unknown) {
  const beforeSnapshot = asRecord(before);
  const afterSnapshot = asRecord(after);
  const keys = [...new Set([...Object.keys(beforeSnapshot), ...Object.keys(afterSnapshot)])].sort();

  return keys.filter(
    (key) => JSON.stringify(beforeSnapshot[key]) !== JSON.stringify(afterSnapshot[key])
  );
}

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
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (studio instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Catalog / Tour Studio"
          title="Tour editor studio"
          description="Tour studio data is currently unavailable."
        />
        <ErrorState title="Tour studio unavailable" description={studio.message} />
      </div>
    );
  }

  if (!studio) {
    notFound();
  }

  const latestDraftVersion = studio.versions.find(
    (version) =>
      version.entityType === 'Tour' &&
      ['draft', 'in_review', 'approved', 'scheduled'].includes(version.status)
  );
  const latestPublishedVersion = studio.versions.find(
    (version) => version.entityType === 'Tour' && version.status === 'published'
  );
  const draftVsLiveFields =
    latestDraftVersion && latestPublishedVersion
      ? compareSnapshots(latestPublishedVersion.snapshot, latestDraftVersion.snapshot)
      : [];
  const [channelMappings, qaIssues, mediaLibrary] = await Promise.all([
    fetchAdminGateway<{
      mappings: Array<{
        id: string;
        entityType: string;
        entityId: string;
        channelCode: string;
        externalRef: string;
        mappingStatus: string;
        readiness: string;
        notes?: string | null;
        updatedAt: string;
      }>;
    }>(
      `/api/admin/catalog/channel-mappings?entityType=Tour&entityId=${studio.tour.id}&limit=40`
    ).catch(() => ({ mappings: [] })),
    fetchAdminGateway<{
      issues: Array<{
        id: string;
        severity: 'blocker' | 'warning';
        section: string;
        message: string;
        status: 'open' | 'acknowledged' | 'resolved' | 'ignored';
      }>;
      counts: {
        total: number;
        blockers: number;
        warnings: number;
        byStatus: {
          open: number;
          acknowledged: number;
          resolved: number;
          ignored: number;
        };
      };
    }>(`/api/admin/catalog/qa-issues?entityId=${studio.tour.id}&includeChildren=1&limit=40`).catch(
      () => ({
        issues: [],
        counts: {
          total: 0,
          blockers: 0,
          warnings: 0,
          byStatus: { open: 0, acknowledged: 0, resolved: 0, ignored: 0 },
        },
      })
    ),
    getMediaLibraryData().catch(() => null),
  ]);
  const publishGateBlocked = qaIssues.counts.blockers > 0;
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

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Tour Studio"
        title={studio.tour.title}
        description="Move this record through guided authoring, QA, and release governance with clear blocker posture."
        meta={`${studio.tour.readinessScore}% readiness`}
        actions={
          <>
            <Link
              href={`/catalog/options?tour=${studio.tour.id}`}
              className="control-secondary-link"
            >
              Open options studio
            </Link>
            <Link href="/governance/releases" className="control-secondary-link">
              Review release workspace
            </Link>
          </>
        }
      />

      {releaseFeedbackStatus && releaseFeedbackMessage ? (
        <p className={`form-alert form-alert-${releaseFeedbackStatus}`}>{releaseFeedbackMessage}</p>
      ) : null}

      <section className="filter-strip">
        <div className="tour-studio-header-links">
          <Link href="/catalog/tours" className="control-secondary-link">
            Back to tours
          </Link>
          <Link href={`/catalog/options?tour=${studio.tour.id}`} className="control-secondary-link">
            Open options studio
          </Link>
          <Link
            href={`/catalog/tours/${studio.tour.id}/preview`}
            className="control-secondary-link"
          >
            Open preview
          </Link>
          <Link href="/governance/releases" className="control-primary-link">
            Review release workspace
          </Link>
        </div>
        <div className="tour-studio-header-meta">
          <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.lifecycle}</StatusBadge>
          <StatusBadge tone={toneForChecklist(studio.blockers.length, 'blocked')}>
            {studio.blockers.length} blockers
          </StatusBadge>
          <StatusBadge tone={toneForChecklist(studio.warnings.length, 'watch')}>
            {studio.warnings.length} warnings
          </StatusBadge>
        </div>
      </section>

      <section className="studio-shell">
        <aside className="studio-step-rail workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Workflow</span>
              <h2>Editor rail</h2>
            </div>
          </div>

          <div className="studio-step-list">
            {studio.steps.map((step, index) => (
              <div key={step.id} className="studio-step">
                <div className="studio-step-index">{index + 1}</div>
                <div className="studio-step-copy">
                  <strong>{step.label}</strong>
                  <span>{step.summary}</span>
                </div>
                <StatusBadge tone={step.state}>{step.state}</StatusBadge>
              </div>
            ))}
          </div>
        </aside>

        <div className="studio-canvas">
          <EditorSessionPresence
            entityType="Tour"
            entityId={studio.tour.id}
            entityLabel={studio.tour.title}
          />

          <section className="workspace-panel studio-section">
            <TourStudioEditorForm studio={studio} mediaAssets={mediaAssets} />
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Basics</span>
                <h2>Identity and release posture</h2>
              </div>
              <StatusBadge tone={studio.tour.lifecycle}>{studio.tour.statusLabel}</StatusBadge>
            </div>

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
              <p className="inspector-copy">Subtitle is still open and needs merchandising copy.</p>
            )}

            {studio.badges.length ? (
              <div className="pill-row">
                {studio.badges.map((badge) => (
                  <span key={badge} className="filter-pill">
                    {badge}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Media</span>
                <h2>Hero, gallery, and visual health</h2>
              </div>
            </div>

            {studio.heroImage ? (
              <div className="studio-media-hero">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={studio.heroImage} alt={studio.tour.title} className="studio-hero-image" />
              </div>
            ) : (
              <div className="studio-placeholder">Hero media has not been assigned yet.</div>
            )}

            {studio.gallery.length ? (
              <div className="studio-asset-strip">
                {studio.gallery.slice(0, 5).map((asset, index) => (
                  <div key={`${asset}-${index}`} className="studio-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={asset} alt={`${studio.tour.title} gallery ${index + 1}`} />
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Summary</span>
                <h2>Content package and trust signals</h2>
              </div>
            </div>

            {studio.description ? (
              <p className="inspector-copy">{studio.description}</p>
            ) : (
              <p className="inspector-copy">
                Description is still missing, so the editor needs a stronger public narrative.
              </p>
            )}

            <div className="studio-grid-two">
              <div>
                <span className="inspector-label">Highlights</span>
                <ul className="support-list">
                  {studio.tour.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="inspector-label">Preview surfaces</span>
                <div className="pill-row">
                  {studio.previewSurfaces.map((surface) => (
                    <span key={surface} className="filter-pill">
                      {surface}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Booking basics</span>
                <h2>Pricing, guide, and operational hooks</h2>
              </div>
            </div>

            <div className="studio-fact-grid">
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
              <div>
                <span>Guide languages</span>
                <strong>
                  {studio.guideLanguages.length ? studio.guideLanguages.join(', ') : 'Needs review'}
                </strong>
              </div>
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Channel mapping</span>
                <h2>Structured supplier/channel bindings</h2>
              </div>
              <StatusBadge tone={channelMappings.mappings.length ? 'ready' : 'watch'}>
                {channelMappings.mappings.length} mapped
              </StatusBadge>
            </div>

            <form action={createChannelMappingAction} className="studio-form-grid">
              <input type="hidden" name="entityType" value="Tour" />
              <input type="hidden" name="entityId" value={studio.tour.id} />
              <input type="hidden" name="tourId" value={studio.tour.id} />
              <label className="field">
                <span>Channel code</span>
                <input
                  type="text"
                  name="channelCode"
                  placeholder="GYG, VIATOR, KLOOK..."
                  required
                />
              </label>
              <label className="field">
                <span>External reference</span>
                <input type="text" name="externalRef" placeholder="Supplier product id" required />
              </label>
              <label className="field">
                <span>Status</span>
                <select name="mappingStatus" defaultValue="pending">
                  <option value="pending">pending</option>
                  <option value="mapped">mapped</option>
                  <option value="error">error</option>
                  <option value="disabled">disabled</option>
                </select>
              </label>
              <label className="field">
                <span>Readiness</span>
                <select name="readiness" defaultValue="watch">
                  <option value="ready">ready</option>
                  <option value="watch">watch</option>
                  <option value="blocked">blocked</option>
                </select>
              </label>
              <label className="field field-span-full">
                <span>Notes</span>
                <input type="text" name="notes" placeholder="Mapping context, constraints, owner" />
              </label>
              <div className="field-span-full inspector-actions">
                <button type="submit" className="control-secondary-link">
                  Add channel mapping
                </button>
              </div>
            </form>

            <div className="stack-list">
              {channelMappings.mappings.length ? (
                channelMappings.mappings.map((mapping) => (
                  <div key={mapping.id} className="stack-row">
                    <form
                      action={updateChannelMappingAction}
                      className="studio-form-grid field-span-full"
                    >
                      <input type="hidden" name="mappingId" value={mapping.id} />
                      <input type="hidden" name="tourId" value={studio.tour.id} />
                      <label className="field">
                        <span>Channel</span>
                        <input type="text" name="channelCode" defaultValue={mapping.channelCode} />
                      </label>
                      <label className="field">
                        <span>External ref</span>
                        <input type="text" name="externalRef" defaultValue={mapping.externalRef} />
                      </label>
                      <label className="field">
                        <span>Status</span>
                        <input
                          type="text"
                          name="mappingStatus"
                          defaultValue={mapping.mappingStatus}
                        />
                      </label>
                      <label className="field">
                        <span>Readiness</span>
                        <input type="text" name="readiness" defaultValue={mapping.readiness} />
                      </label>
                      <label className="field field-span-full">
                        <span>Notes</span>
                        <input type="text" name="notes" defaultValue={mapping.notes ?? ''} />
                      </label>
                      <div className="field-span-full stack-row-meta">
                        <StatusBadge tone={mapping.readiness === 'ready' ? 'ready' : 'watch'}>
                          {mapping.mappingStatus}
                        </StatusBadge>
                        <small>{new Date(mapping.updatedAt).toLocaleString('en-GB')}</small>
                        <button type="submit" className="control-secondary-link">
                          Save mapping
                        </button>
                      </div>
                    </form>
                    <div className="stack-row-meta">
                      <form action={deleteChannelMappingAction}>
                        <input type="hidden" name="mappingId" value={mapping.id} />
                        <input type="hidden" name="tourId" value={studio.tour.id} />
                        <button type="submit" className="control-secondary-link">
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>
                ))
              ) : (
                <div className="stack-row">
                  <div className="stack-row-copy">
                    <strong>No channel mappings yet</strong>
                    <span>Create at least one mapping before multi-channel releases.</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Options</span>
                <h2>Sellable option architecture</h2>
              </div>
              <Link href={`/catalog/options?tour=${studio.tour.id}`} className="panel-link">
                Open options studio
              </Link>
            </div>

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

                  <div className="pill-row">
                    {option.merchandisingBadges.map((badge) => (
                      <span key={badge} className="filter-pill">
                        {badge}
                      </span>
                    ))}
                  </div>

                  <div className="option-summary-facts">
                    <span>{option.scheduleSummary}</span>
                    <span>{option.languageSummary}</span>
                    <span>{option.meetingSummary}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Routing</span>
                <h2>Itinerary and meeting logistics</h2>
              </div>
            </div>

            <div className="studio-grid-two">
              <div>
                <span className="inspector-label">Itinerary stops</span>
                <ul className="support-list">
                  {studio.itineraryStops.length ? (
                    studio.itineraryStops.map((stop) => <li key={stop}>{stop}</li>)
                  ) : (
                    <li>Itinerary has not been configured yet.</li>
                  )}
                </ul>
              </div>
              <div>
                <span className="inspector-label">Meeting setup</span>
                <div className="studio-fact-stack">
                  <div>
                    <span>Mode</span>
                    <strong>{studio.meetingMode}</strong>
                  </div>
                  <div>
                    <span>Meeting points</span>
                    <strong>{studio.meetingPointsCount}</strong>
                  </div>
                  <div>
                    <span>Pickup summary</span>
                    <strong>{studio.pickupSummary ?? 'Needs review'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Policies</span>
                <h2>Inclusions, exclusions, and important info</h2>
              </div>
            </div>

            <div className="studio-grid-three">
              <div>
                <span className="inspector-label">Inclusions</span>
                <ul className="support-list">
                  {studio.includes.length ? (
                    studio.includes.map((item) => <li key={item}>{item}</li>)
                  ) : (
                    <li>Inclusions need setup.</li>
                  )}
                </ul>
              </div>
              <div>
                <span className="inspector-label">Exclusions</span>
                <ul className="support-list">
                  {studio.excludes.length ? (
                    studio.excludes.map((item) => <li key={item}>{item}</li>)
                  ) : (
                    <li>Exclusions need setup.</li>
                  )}
                </ul>
              </div>
              <div>
                <span className="inspector-label">Important info</span>
                <ul className="support-list">
                  {studio.importantInfo.length ? (
                    studio.importantInfo.map((item) => <li key={item}>{item}</li>)
                  ) : (
                    <li>Important info is still empty.</li>
                  )}
                </ul>
              </div>
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Release</span>
                <h2>Preview and release package</h2>
              </div>
            </div>

            <div className="studio-fact-grid">
              {studio.releaseFacts.map((fact) => (
                <div key={fact.label}>
                  <span>{fact.label}</span>
                  <strong>{fact.value}</strong>
                </div>
              ))}
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Draft vs live changes</span>
                <strong>{draftVsLiveFields.length}</strong>
              </div>
              <div>
                <span>Latest draft version</span>
                <strong>
                  {latestDraftVersion ? `v${latestDraftVersion.versionNumber}` : 'No draft version'}
                </strong>
              </div>
              <div>
                <span>Latest published version</span>
                <strong>
                  {latestPublishedVersion
                    ? `v${latestPublishedVersion.versionNumber}`
                    : 'No published version'}
                </strong>
              </div>
              <div>
                <span>Top changed fields</span>
                <strong>
                  {draftVsLiveFields.length
                    ? draftVsLiveFields.slice(0, 3).join(', ')
                    : 'Draft matches live snapshot'}
                </strong>
              </div>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>QA blockers</span>
                <strong>{qaIssues.counts.blockers}</strong>
              </div>
              <div>
                <span>QA warnings</span>
                <strong>{qaIssues.counts.warnings}</strong>
              </div>
              <div>
                <span>Open findings</span>
                <strong>{qaIssues.counts.byStatus.open}</strong>
              </div>
              <div>
                <span>Gate status</span>
                <strong>{publishGateBlocked ? 'Blocked' : 'Clear for release actions'}</strong>
              </div>
            </div>

            <div className="studio-grid-two">
              <div>
                <span className="inspector-label">Release QA findings</span>
                <ul className="support-list">
                  {qaIssues.issues.length ? (
                    qaIssues.issues.slice(0, 6).map((issue) => (
                      <li key={issue.id}>
                        [{issue.severity}] {issue.section}: {issue.message}
                      </li>
                    ))
                  ) : (
                    <li>No scoped QA findings remain on this release package.</li>
                  )}
                </ul>
              </div>
              <div>
                <span className="inspector-label">Gate behavior</span>
                <ul className="support-list">
                  <li>Submit for review stays available even when blockers exist.</li>
                  <li>Approve, schedule, and publish are stopped by blocker-grade QA issues.</li>
                  <li>
                    Warnings stay visible, but they do not stop release movement by themselves.
                  </li>
                </ul>
              </div>
            </div>

            <div className="inspector-actions">
              <Link href="/governance/releases" className="control-primary-link">
                Submit for release review
              </Link>
              <Link href="/governance/audit" className="control-secondary-link">
                Inspect audit trail
              </Link>
            </div>

            <div className="studio-grid-three">
              <form action={updateTourReleaseAction} className="field-group">
                <input type="hidden" name="tourId" value={studio.tour.id} />
                <input type="hidden" name="action" value="submit" />
                <label className="field">
                  <span>Review note</span>
                  <input
                    type="text"
                    name="changeNote"
                    placeholder="What changed in this package?"
                  />
                </label>
                <button type="submit" className="control-secondary-link">
                  Submit for review
                </button>
              </form>

              <form action={updateTourReleaseAction} className="field-group">
                <input type="hidden" name="tourId" value={studio.tour.id} />
                <input type="hidden" name="action" value="schedule" />
                <label className="field">
                  <span>Schedule publish</span>
                  <input type="datetime-local" name="scheduledFor" />
                </label>
                <label className="field">
                  <span>Change note</span>
                  <input type="text" name="changeNote" placeholder="Reason for scheduled release" />
                </label>
                <button
                  type="submit"
                  className="control-secondary-link"
                  disabled={publishGateBlocked}
                >
                  Schedule release
                </button>
              </form>

              <form action={updateTourReleaseAction} className="field-group">
                <input type="hidden" name="tourId" value={studio.tour.id} />
                <input type="hidden" name="action" value="publish" />
                <label className="field">
                  <span>Publish note</span>
                  <input type="text" name="changeNote" placeholder="Why this is safe to go live" />
                </label>
                <button
                  type="submit"
                  className="control-primary-link"
                  disabled={publishGateBlocked}
                >
                  Publish now
                </button>
              </form>
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Version history</span>
                <h2>Recorded catalog changes</h2>
              </div>
            </div>

            <div className="version-list">
              {studio.versions.length ? (
                studio.versions.map((version) => {
                  const changedFields = Array.isArray(version.diffSummary?.changedFields)
                    ? version.diffSummary.changedFields
                    : [];

                  return (
                    <div key={version.id} className="version-row">
                      <div className="version-row-copy">
                        <strong>
                          {version.entityType} v{version.versionNumber}
                        </strong>
                        <span>
                          {version.status} · {new Date(version.createdAt).toLocaleString('en-GB')}
                        </span>
                        <small>
                          {version.createdByEmail || 'SeaLand staff'}
                          {version.changeNote ? ` · ${version.changeNote}` : ''}
                        </small>
                      </div>
                      <div className="stack-row-meta">
                        <StatusBadge tone={version.status === 'published' ? 'published' : 'watch'}>
                          {version.status}
                        </StatusBadge>
                        <small>
                          {changedFields.length
                            ? changedFields.slice(0, 4).join(', ')
                            : 'Snapshot recorded'}
                        </small>
                        {version.entityType === 'Tour' || version.entityType === 'TourOption' ? (
                          <form action={applyCatalogVersionAction} className="inline-form">
                            <input type="hidden" name="versionId" value={version.id} />
                            <input type="hidden" name="tourId" value={studio.tour.id} />
                            {version.entityType === 'TourOption' ? (
                              <input type="hidden" name="optionId" value={version.entityId} />
                            ) : null}
                            <button type="submit" className="control-secondary-link">
                              Apply to draft
                            </button>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="studio-placeholder">
                  No release versions have been recorded for this tour yet.
                </div>
              )}
            </div>
          </section>
        </div>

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

          <div className="inspector-section">
            <span className="inspector-label">Blocking errors</span>
            <ul className="support-list">
              {studio.blockers.length ? (
                studio.blockers.map((blocker) => <li key={blocker}>{blocker}</li>)
              ) : (
                <li>No blocking issues are open.</li>
              )}
            </ul>
          </div>

          <div className="inspector-section">
            <span className="inspector-label">Warnings</span>
            <ul className="support-list">
              {studio.warnings.length ? (
                studio.warnings.map((warning) => <li key={warning}>{warning}</li>)
              ) : (
                <li>No warnings remain on this release package.</li>
              )}
            </ul>
          </div>
        </aside>
      </section>
    </div>
  );
}
