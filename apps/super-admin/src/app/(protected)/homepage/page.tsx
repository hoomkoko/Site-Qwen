import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { HomepagePreviewConsole } from '@/components/studio/homepage-preview-console';
import { HomepageControlForm } from '@/components/studio/homepage-control-form';
import { HomepageReleasePanel } from '@/components/studio/homepage-release-panel';
import {
  ControlPageHeader,
  ControlEditorHeader,
  ControlEditorPageLayout,
  ControlSectionHeader,
  ControlStaticPageTabs,
  ErrorState,
  MetricBlock,
  UnsavedChangesBar,
} from '@/components/workspace/control-plane-primitives';
import { buildSuperAdminBreadcrumbs } from '@/components/shell/super-admin-route-inventory';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { requireSuperAdminSurfaceAccess } from '@/lib/super-admin-auth';
import {
  getCatalogEditorReferenceData,
  getMediaLibraryData,
  getSuperAdminMigrationFlags,
} from '@/lib/super-admin-control-data';
import { getHomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';

function toneForReadiness(status: 'ready' | 'warning' | 'blocked') {
  if (status === 'ready') {
    return 'ready';
  }

  return status === 'blocked' ? 'blocked' : 'watch';
}

export default async function HomepagePage() {
  await requireSuperAdminSurfaceAccess('homepage');
  const migrationFlags = getSuperAdminMigrationFlags();

  const [workspaceResult, mediaLibraryResult, referenceDataResult] = await Promise.allSettled([
    getHomepageMerchandisingWorkspace(),
    getMediaLibraryData(),
    getCatalogEditorReferenceData(),
  ]);

  const workspace =
    workspaceResult.status === 'fulfilled'
      ? workspaceResult.value
      : workspaceResult.reason instanceof AdminGatewayError
        ? workspaceResult.reason
        : (() => {
            throw workspaceResult.reason;
          })();

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Homepage"
          title="Homepage editor"
          description="Homepage data is currently unavailable."
        />
        <ErrorState title="Homepage unavailable" description={workspace.message} />
      </div>
    );
  }

  const mediaAssets =
    mediaLibraryResult.status === 'fulfilled'
      ? mediaLibraryResult.value.images
          .filter((img) => !img.isDeleted)
          .map((img) => ({
            id: img.id,
            url: img.url,
            alt: img.alt,
            category: img.category,
            heroReady: img.heroReady,
            verticalReady: img.verticalReady,
            needsReview: img.needsReview,
            duplicateWatch: img.duplicateWatch,
            usageCount: img.usageCount,
            usageReferences: img.usageReferences,
          }))
      : undefined;

  const versions = workspace.homepage.versions ?? [];
  const categories =
    referenceDataResult.status === 'fulfilled' ? referenceDataResult.value.categories : [];

  return (
    <ControlEditorPageLayout
      header={
        <ControlEditorHeader
          breadcrumbs={buildSuperAdminBreadcrumbs('/homepage')}
          eyebrow="Homepage"
          title="Homepage editor"
          description="Edit blocks, featured tours, destination order, hero media, and publishing posture from one storefront-first workspace."
          status={
            <StatusBadge tone={toneForReadiness(workspace.readiness.status)}>
              {workspace.readiness.status}
            </StatusBadge>
          }
          actions={
            <Link href="/users-access" className="control-secondary-link">
              Audit history
            </Link>
          }
        />
      }
      tabs={
        <ControlStaticPageTabs
          activeId="content"
          tabs={[
            { id: 'content', label: 'Content' },
            { id: 'preview', label: 'Preview' },
            { id: 'release', label: 'Release' },
          ]}
        />
      }
      footer={
        workspace.pendingChanges.length > 0 ? (
          <UnsavedChangesBar
            message={`${workspace.pendingChanges.length} pending homepage change(s) are still in draft.`}
            actions={
              <a
                href={workspace.previewUrls.draft}
                target="_blank"
                rel="noreferrer"
                className="control-secondary-link"
              >
                Open draft preview
              </a>
            }
          />
        ) : undefined
      }
    >
      <div className="homepage-editor-workspace">
        <section className="metric-strip cp-metric-strip">
          <MetricBlock
            label="Readiness"
            value={workspace.readiness.status}
            support={`${workspace.readiness.blockers.length} issue-grade warning(s) in draft`}
            tone={workspace.readiness.status === 'blocked' ? 'danger' : 'info'}
          />
          <MetricBlock
            label="Homepage blocks"
            value={workspace.homepage.draftSnapshot?.blocks?.length ?? 0}
            support="Draft block layout"
            tone="default"
          />
          <MetricBlock
            label="Featured tours"
            value={workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0}
            support="Draft homepage discovery slots"
            tone="default"
          />
          <MetricBlock
            label="Versions"
            value={versions.length}
            support="Publish and rollback checkpoints"
            tone="success"
          />
        </section>

        <section className="homepage-command-deck">
          <section className="workspace-panel studio-section merch-comparison-panel">
            <div className="merch-comparison-header">
              <div>
                <ControlSectionHeader
                  title="Draft vs. live"
                  description="Compare the current homepage draft against the live storefront state before pushing changes."
                />
              </div>
              <StatusBadge tone={toneForReadiness(workspace.readiness.status)}>
                {workspace.readiness.status}
              </StatusBadge>
            </div>

            <div className="merch-state-compare">
              <div className="merch-state-col">
                <span className="merch-state-label merch-state-label-draft">Draft</span>
                <div className="merch-state-facts">
                  <div className="merch-state-fact">
                    <span>Hero mode</span>
                    <strong>{workspace.draftHero.imageMode}</strong>
                  </div>
                  <div className="merch-state-fact">
                    <span>Blocks</span>
                    <strong>{workspace.homepage.draftSnapshot?.blocks?.length ?? 0}</strong>
                  </div>
                  <div className="merch-state-fact">
                    <span>Featured tours</span>
                    <strong>{workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0}</strong>
                  </div>
                  <div className="merch-state-fact">
                    <span>Destinations</span>
                    <strong>
                      {workspace.homepage.draftSnapshot?.visibleDestinationIds.length ?? 0}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="merch-state-divider" aria-hidden="true" />

              <div className="merch-state-col">
                <span className="merch-state-label merch-state-label-live">Live</span>
                <div className="merch-state-facts">
                  <div className="merch-state-fact">
                    <span>Hero mode</span>
                    <strong>{workspace.liveHero.imageMode}</strong>
                  </div>
                  <div className="merch-state-fact">
                    <span>Blocks</span>
                    <strong>{workspace.homepage.liveSnapshot?.blocks?.length ?? 0}</strong>
                  </div>
                  <div className="merch-state-fact">
                    <span>Featured tours</span>
                    <strong>{workspace.homepage.liveSnapshot?.featuredTourIds.length ?? 0}</strong>
                  </div>
                  <div className="merch-state-fact">
                    <span>Destinations</span>
                    <strong>
                      {workspace.homepage.liveSnapshot?.visibleDestinationIds.length ?? 0}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {workspace.pendingChanges.length > 0 ? (
              <div className="merch-pending-changes">
                <span className="merch-pending-label">
                  {workspace.pendingChanges.length} pending change
                  {workspace.pendingChanges.length !== 1 ? 's' : ''}
                </span>
                <ul className="merch-change-list">
                  {workspace.pendingChanges.map((change) => (
                    <li key={change} className="merch-change-item">
                      <span className="merch-change-dot" aria-hidden="true" />
                      <span>{change}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="merch-no-changes">
                Draft matches live homepage, with no pending changes.
              </p>
            )}
          </section>

          {migrationFlags.homepagePreviewConsole ? (
            <HomepagePreviewConsole
              heroTitle={workspace.draftHero.title}
              heroSubtitle={workspace.draftHero.subtitle}
              blockCount={workspace.homepage.draftSnapshot?.blocks?.length ?? 0}
              featuredTourCount={workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0}
              destinationCount={workspace.homepage.draftSnapshot?.visibleDestinationIds.length ?? 0}
              pendingChangeCount={workspace.pendingChanges.length}
              previewUrls={workspace.previewUrls}
            />
          ) : null}
        </section>

        <section className="merchandising-grid">
          <div className="merchandising-main">
            <section className="workspace-panel studio-section">
              <HomepageControlForm
                workspace={workspace}
                mediaAssets={mediaAssets}
                categories={categories}
              />
            </section>
          </div>

          <aside className="merchandising-rail">
            <section className="workspace-panel studio-section">
              <ControlSectionHeader
                title="Publish checklist"
                description="Soft warnings only. Publishing stays available, but the issues below still route to real fixes."
                actions={
                  <StatusBadge tone={toneForReadiness(workspace.readiness.status)}>
                    {workspace.readiness.status}
                  </StatusBadge>
                }
              />

              <div className="stack-list">
                {workspace.readiness.sections.map((section) => (
                  <div key={section.key} className="stack-row">
                    <div className="stack-row-copy">
                      <strong>{section.label}</strong>
                      <span>{section.summary}</span>
                    </div>
                    <div className="stack-row-meta">
                      <StatusBadge tone={toneForReadiness(section.status)}>
                        {section.status}
                      </StatusBadge>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <HomepageReleasePanel
              workspace={workspace}
              showScheduler={migrationFlags.homepageSchedulerConsole}
            />
          </aside>
        </section>
      </div>
    </ControlEditorPageLayout>
  );
}
