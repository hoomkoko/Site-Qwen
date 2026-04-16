import type { AdminGatewayCatalogVersionRecord } from '@sealand/admin-sdk';
import { optionStudioStepDefinitions } from '@sealand/catalog-types';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { StatusBadge } from '@/components/shell/status-badge';
import { EditorSessionPresence } from '@/components/studio/editor-session-presence';
import { OptionStudioEditorForm } from '@/components/studio/option-studio-editor-form';
import { ControlPageHeader, ErrorState } from '@/components/workspace/control-plane-primitives';
import {
  applyCatalogVersionAction,
  createChannelMappingAction,
  deleteChannelMappingAction,
  updateChannelMappingAction,
} from '@/app/(protected)/catalog/actions';
import { AdminGatewayError, fetchAdminGateway } from '@/lib/admin-gateway';
import { getOptionStudioDetail } from '@/lib/super-admin-studio-data';

function asRecord(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

export default async function OptionEditorPage({
  params,
}: {
  params: Promise<{ optionId: string }>;
}) {
  const { optionId } = await params;

  const detail = await getOptionStudioDetail(optionId).catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (detail instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Catalog / Option Studio"
          title="Option editor studio"
          description="Option editor data is currently unavailable."
        />
        <ErrorState title="Option editor unavailable" description={detail.message} />
      </div>
    );
  }

  if (!detail) {
    notFound();
  }

  const [versionsResponse, compareResponse] = await Promise.all([
    fetchAdminGateway<{ versions: AdminGatewayCatalogVersionRecord[] }>(
      `/api/admin/catalog/versions?entityType=TourOption&entityId=${optionId}&limit=12`
    ).catch((error) => {
      if (error instanceof AdminGatewayError) {
        return error;
      }

      throw error;
    }),
    fetchAdminGateway<{
      hasDraftChanges: boolean;
      changedFields: string[];
      draftVersion?: { versionNumber: number } | null;
      liveVersion?: { versionNumber: number } | null;
    }>(`/api/admin/tours/${detail.selectedTour.id}/options/${optionId}/compare`).catch((error) => {
      if (error instanceof AdminGatewayError) {
        return null;
      }

      throw error;
    }),
  ]);
  const channelMappings = await fetchAdminGateway<{
    mappings: Array<{
      id: string;
      channelCode: string;
      externalRef: string;
      mappingStatus: string;
      readiness: string;
      notes?: string | null;
      updatedAt: string;
    }>;
  }>(
    `/api/admin/catalog/channel-mappings?entityType=TourOption&entityId=${optionId}&limit=40`
  ).catch(() => ({ mappings: [] }));
  const option = detail.selectedOption;
  const qaIssues = await fetchAdminGateway<{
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
  }>(`/api/admin/catalog/qa-issues?entityType=TourOption&entityId=${option.id}&limit=20`).catch(
    () => ({
      issues: [],
      counts: {
        total: 0,
        blockers: 0,
        warnings: 0,
        byStatus: { open: 0, acknowledged: 0, resolved: 0, ignored: 0 },
      },
    })
  );

  const badges = option.merchandisingBadges.length ? option.merchandisingBadges : ['No badges'];
  const optionVersions =
    versionsResponse instanceof AdminGatewayError ? [] : versionsResponse.versions;
  const optionContent = asRecord(option.optionContent);
  const identity = asRecord(optionContent?.identity);
  const sellableSummary = asRecord(optionContent?.sellableSummary);
  const languageGuide = asRecord(optionContent?.languageGuide);
  const addonsAndQuestions = asRecord(optionContent?.addonsAndQuestions);
  const publishMeta = asRecord(optionContent?.release);

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Catalog / Option Studio"
        title={option.title}
        description="Manage this sellable booking unit with strict pricing, availability, and policy posture."
        meta={`${option.readinessScore}% readiness`}
        actions={
          <>
            <Link
              href={`/catalog/tours/${detail.selectedTour.id}`}
              className="control-secondary-link"
            >
              Open parent tour
            </Link>
            <Link href="/catalog/tours?view=unpublished" className="control-secondary-link">
              Publish queue
            </Link>
          </>
        }
      />

      <section className="studio-shell">
        <aside className="studio-step-rail workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Workflow</span>
              <h2>Option rail</h2>
            </div>
          </div>

          <div className="studio-step-list">
            {optionStudioStepDefinitions.map((label, index) => (
              <div key={label} className="studio-step">
                <div className="studio-step-index">{index + 1}</div>
                <div className="studio-step-copy">
                  <strong>{label}</strong>
                  <span>
                    {index === 0
                      ? 'Identity and merchandising posture.'
                      : index === 2
                        ? option.priceLabel
                        : index === 3
                          ? option.scheduleSummary
                          : index === 6
                            ? option.meetingSummary
                            : option.nextAction}
                  </span>
                </div>
                <StatusBadge tone={option.state}>{option.state}</StatusBadge>
              </div>
            ))}
          </div>
        </aside>

        <div className="studio-canvas">
          <EditorSessionPresence
            entityType="TourOption"
            entityId={option.id}
            entityLabel={option.title}
          />

          <section className="workspace-panel studio-section">
            <OptionStudioEditorForm tourId={detail.selectedTour.id} option={option} />
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Preview & publish</span>
                <h2>Sellable posture</h2>
              </div>
              <StatusBadge tone={option.state}>{option.readinessScore}%</StatusBadge>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Tour</span>
                <strong>{detail.selectedTour.title}</strong>
              </div>
              <div>
                <span>Price</span>
                <strong>{option.priceLabel}</strong>
              </div>
              <div>
                <span>Schedule</span>
                <strong>{option.scheduleSummary}</strong>
              </div>
              <div>
                <span>Languages</span>
                <strong>{option.languageSummary}</strong>
              </div>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Recurrence</span>
                <strong>{option.recurrenceSummary}</strong>
              </div>
              <div>
                <span>Blackouts</span>
                <strong>{option.blackoutSummary}</strong>
              </div>
              <div>
                <span>Capacity</span>
                <strong>{option.capacitySummary}</strong>
              </div>
              <div>
                <span>Policies</span>
                <strong>{option.policySummary}</strong>
              </div>
            </div>

            <div className="studio-fact-grid">
              <div>
                <span>Draft vs live changes</span>
                <strong>{compareResponse?.changedFields?.length ?? 0}</strong>
              </div>
              <div>
                <span>Latest draft version</span>
                <strong>
                  {compareResponse?.draftVersion?.versionNumber
                    ? `v${compareResponse.draftVersion.versionNumber}`
                    : 'No draft version'}
                </strong>
              </div>
              <div>
                <span>Latest published version</span>
                <strong>
                  {compareResponse?.liveVersion?.versionNumber
                    ? `v${compareResponse.liveVersion.versionNumber}`
                    : 'No published version'}
                </strong>
              </div>
              <div>
                <span>Top changed fields</span>
                <strong>
                  {compareResponse?.changedFields?.length
                    ? compareResponse.changedFields.slice(0, 3).join(', ')
                    : 'Draft matches live snapshot'}
                </strong>
              </div>
            </div>

            <div className="pill-row">
              {badges.map((badge) => (
                <span key={badge} className="filter-pill">
                  {badge}
                </span>
              ))}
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
                <span>Gate posture</span>
                <strong>
                  {qaIssues.counts.blockers ? 'Needs fixes' : 'No blocker-grade issues'}
                </strong>
              </div>
            </div>

            {optionContent ? (
              <div className="studio-fact-grid">
                <div>
                  <span>Internal label</span>
                  <strong>{asString(identity?.internalLabel) || 'Not set'}</strong>
                </div>
                <div>
                  <span>Variant label</span>
                  <strong>{asString(sellableSummary?.variantLabel) || 'Not set'}</strong>
                </div>
                <div>
                  <span>Guide notes</span>
                  <strong>{asString(languageGuide?.guideModeNotes) || 'Not set'}</strong>
                </div>
                <div>
                  <span>Publish notes</span>
                  <strong>{asString(publishMeta?.releaseNotes) || 'Not set'}</strong>
                </div>
                <div>
                  <span>Add-ons</span>
                  <strong>
                    {Array.isArray(addonsAndQuestions?.addons)
                      ? addonsAndQuestions.addons.length
                      : 0}
                  </strong>
                </div>
                <div>
                  <span>Required questions</span>
                  <strong>
                    {Array.isArray(addonsAndQuestions?.requiredQuestions)
                      ? addonsAndQuestions.requiredQuestions.length
                      : 0}
                  </strong>
                </div>
                <div>
                  <span>Conditional questions</span>
                  <strong>
                    {Array.isArray(addonsAndQuestions?.conditionalQuestions)
                      ? addonsAndQuestions.conditionalQuestions.length
                      : 0}
                  </strong>
                </div>
                <div>
                  <span>Manual sold-out</span>
                  <strong>{publishMeta?.manualSoldOutOverride ? 'Enabled' : 'Disabled'}</strong>
                </div>
              </div>
            ) : null}

            <div className="studio-grid-three">
              <div>
                <span className="inspector-label">Option card preview</span>
                <ul className="support-list">
                  <li>{option.title}</li>
                  <li>{option.priceLabel}</li>
                  <li>{option.scheduleSummary}</li>
                </ul>
              </div>
              <div>
                <span className="inspector-label">Booking sidebar preview</span>
                <ul className="support-list">
                  <li>{option.languageSummary}</li>
                  <li>{option.capacitySummary}</li>
                  <li>{option.cancellationSummary}</li>
                </ul>
              </div>
              <div>
                <span className="inspector-label">Checkout summary preview</span>
                <ul className="support-list">
                  <li>{detail.selectedTour.title}</li>
                  <li>{option.title}</li>
                  <li>{option.priceLabel}</li>
                </ul>
              </div>
            </div>

            <ul className="support-list">
              {qaIssues.issues.length ? (
                qaIssues.issues.slice(0, 5).map((issue) => (
                  <li key={issue.id}>
                    [{issue.severity}] {issue.section}: {issue.message}
                  </li>
                ))
              ) : (
                <li>No option-specific QA findings remain.</li>
              )}
            </ul>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Version history</span>
                <h2>Option snapshots</h2>
              </div>
            </div>

            <div className="version-list">
              {optionVersions.length ? (
                optionVersions.map((version) => {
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
                        <form action={applyCatalogVersionAction} className="inline-form">
                          <input type="hidden" name="versionId" value={version.id} />
                          <input type="hidden" name="tourId" value={detail.selectedTour.id} />
                          <input type="hidden" name="optionId" value={option.id} />
                          <button type="submit" className="control-secondary-link">
                            Apply to draft
                          </button>
                        </form>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="studio-placeholder">No option versions are recorded yet.</div>
              )}
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Channel mapping</span>
                <h2>Option-level channel bindings</h2>
              </div>
              <StatusBadge tone={channelMappings.mappings.length ? 'ready' : 'watch'}>
                {channelMappings.mappings.length} mapped
              </StatusBadge>
            </div>

            <form action={createChannelMappingAction} className="studio-form-grid">
              <input type="hidden" name="entityType" value="TourOption" />
              <input type="hidden" name="entityId" value={option.id} />
              <input type="hidden" name="parentEntityId" value={detail.selectedTour.id} />
              <input type="hidden" name="tourId" value={detail.selectedTour.id} />
              <input type="hidden" name="optionId" value={option.id} />
              <label className="field">
                <span>Channel code</span>
                <input type="text" name="channelCode" required />
              </label>
              <label className="field">
                <span>External ref</span>
                <input type="text" name="externalRef" required />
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
                <input type="text" name="notes" placeholder="Per-channel option constraints" />
              </label>
              <div className="field-span-full inspector-actions">
                <button type="submit" className="control-secondary-link">
                  Add mapping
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
                      <input type="hidden" name="tourId" value={detail.selectedTour.id} />
                      <input type="hidden" name="optionId" value={option.id} />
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
                        <input type="hidden" name="tourId" value={detail.selectedTour.id} />
                        <input type="hidden" name="optionId" value={option.id} />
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
                    <strong>No option mappings yet</strong>
                    <span>Map this option to channels before publishing.</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="studio-sidebar workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Links</span>
              <h2>Related surfaces</h2>
            </div>
          </div>

          <div className="inspector-actions">
            <Link
              href={`/catalog/tours/${detail.selectedTour.id}`}
              className="control-secondary-link"
            >
              Open parent tour
            </Link>
            <Link
              href={`/catalog/options?tour=${detail.selectedTour.id}`}
              className="control-primary-link"
            >
              Back to options workspace
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
