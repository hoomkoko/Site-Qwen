import { StatusBadge } from '@/components/shell/status-badge';
import { HomepageControlForm } from '@/components/studio/homepage-control-form';
import { HomepageReleasePanel } from '@/components/studio/homepage-release-panel';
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
        <section className="workspace-header">
          <div>
            <span className="eyebrow">Merchandising</span>
            <h1>Homepage control center</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to operate the
            homepage draft, publish controls, and rollback history from SeaLand Control.
          </p>
        </section>
      </div>
    );
  }

  const versions = workspace.homepage.versions ?? [];

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Merchandising</span>
          <h1>Homepage control center</h1>
        </div>
        <p className="workspace-copy">
          Own the homepage draft as a release surface: shape discovery inventory, verify the hero
          package, preview the result, and publish or roll back with intent.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Readiness</span>
          <strong>{workspace.readiness.status}</strong>
          <small>{workspace.readiness.blockers.length} blocker-grade issues in the draft</small>
        </article>
        <article className="metric-tile">
          <span>Featured tours</span>
          <strong>{workspace.homepage.draftSnapshot?.featuredTourIds.length ?? 0}</strong>
          <small>Homepage discovery slots currently assigned in draft</small>
        </article>
        <article className="metric-tile">
          <span>Visible destinations</span>
          <strong>{workspace.homepage.draftSnapshot?.visibleDestinationIds.length ?? 0}</strong>
          <small>Destination map rows staying visible on the homepage</small>
        </article>
        <article className="metric-tile">
          <span>Versions</span>
          <strong>{versions.length}</strong>
          <small>Publish and rollback checkpoints available right now</small>
        </article>
      </section>

      <section className="merchandising-grid">
        <div className="merchandising-main">
          <section className="workspace-panel studio-section">
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Release posture</span>
                <h2>Draft versus live</h2>
              </div>
              <StatusBadge tone={toneForReadiness(workspace.readiness.status)}>
                {workspace.readiness.status}
              </StatusBadge>
            </div>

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
            <div className="panel-head">
              <div>
                <span className="panel-kicker">Readiness</span>
                <h2>Publish checklist</h2>
              </div>
              <StatusBadge tone={toneForReadiness(workspace.readiness.status)}>
                {workspace.readiness.status}
              </StatusBadge>
            </div>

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
