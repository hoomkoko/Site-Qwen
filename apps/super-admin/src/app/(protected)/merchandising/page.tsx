import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { HomepageControlForm } from '@/components/studio/homepage-control-form';
import { HomepageReleasePanel } from '@/components/studio/homepage-release-panel';
import {
  ControlPageHeader,
  ControlSectionHeader,
  ErrorState,
  MetricBlock,
} from '@/components/workspace/control-plane-primitives';
import { AdminGatewayError } from '@/lib/admin-gateway';
import { getHomepageMerchandisingWorkspace } from '@/lib/super-admin-merchandising-data';

function toneForReadiness(status: 'ready' | 'warning' | 'blocked') {
  if (status === 'ready') {
    return 'ready';
  }

  return status === 'blocked' ? 'blocked' : 'watch';
}

export default async function MerchandisingPage() {
  const workspace = await getHomepageMerchandisingWorkspace().catch((error) => {
    if (error instanceof AdminGatewayError) {
      return error;
    }

    throw error;
  });

  if (workspace instanceof AdminGatewayError) {
    return (
      <div className="workspace-page">
        <ControlPageHeader
          eyebrow="Merchandising"
          title="Homepage control center"
          description="Homepage merchandising data is currently unavailable."
        />
        <ErrorState title="Merchandising unavailable" description={workspace.message} />
      </div>
    );
  }

  const versions = workspace.homepage.versions ?? [];

  return (
    <div className="workspace-page">
      <ControlPageHeader
        eyebrow="Merchandising"
        title="Homepage control center"
        description="Treat homepage composition as a release-governed workflow with explicit draft vs live posture."
        meta={`${workspace.pendingChanges.length} pending change(s)`}
        actions={
          <>
            <Link href="/governance/releases" className="control-secondary-link">
              Release governance
            </Link>
            <Link href="/governance/audit" className="control-secondary-link">
              Audit timeline
            </Link>
          </>
        }
      />

      <section className="metric-strip cp-metric-strip">
        <MetricBlock
          label="Readiness"
          value={workspace.readiness.status}
          support={`${workspace.readiness.blockers.length} blocker-grade issues in draft`}
          tone={workspace.readiness.status === 'blocked' ? 'danger' : 'info'}
        />
        <MetricBlock
          label="Featured tours"
          value={workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0}
          support="Draft homepage discovery slots"
          tone="default"
        />
        <MetricBlock
          label="Visible destinations"
          value={workspace.homepage.draftSnapshot?.visibleDestinationIds.length ?? 0}
          support="Draft destination map rows"
          tone="default"
        />
        <MetricBlock
          label="Versions"
          value={versions.length}
          support="Publish and rollback checkpoints"
          tone="success"
        />
      </section>

      <section className="merchandising-grid">
        <div className="merchandising-main">
          <section className="workspace-panel studio-section">
            <ControlSectionHeader
              title="Draft versus live"
              description="Compare current draft posture against live homepage state."
              actions={
                <StatusBadge tone={toneForReadiness(workspace.readiness.status)}>
                  {workspace.readiness.status}
                </StatusBadge>
              }
            />

            <div className="studio-fact-grid">
              <div>
                <span>Draft hero mode</span>
                <strong>{workspace.draftHero.imageMode}</strong>
              </div>
              <div>
                <span>Live hero mode</span>
                <strong>{workspace.liveHero.imageMode}</strong>
              </div>
              <div>
                <span>Draft featured tours</span>
                <strong>{workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0}</strong>
              </div>
              <div>
                <span>Live featured tours</span>
                <strong>{workspace.homepage.liveSnapshot?.featuredTourIds.length ?? 0}</strong>
              </div>
            </div>

            <div className="pill-row">
              {workspace.pendingChanges.length ? (
                workspace.pendingChanges.map((change) => (
                  <span key={change} className="filter-pill">
                    {change}
                  </span>
                ))
              ) : (
                <span className="filter-pill">Draft matches live homepage</span>
              )}
            </div>
          </section>

          <section className="workspace-panel studio-section">
            <HomepageControlForm workspace={workspace} />
          </section>
        </div>

        <aside className="merchandising-rail">
          <section className="workspace-panel studio-section">
            <ControlSectionHeader
              title="Publish checklist"
              description="Checklist posture by homepage section."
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

          <HomepageReleasePanel workspace={workspace} />
        </aside>
      </section>
    </div>
  );
}
