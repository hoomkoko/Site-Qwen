import Link from 'next/link';

import { StatusBadge } from '@/components/shell/status-badge';
import { AdminGatewayError, getAdminGatewayBaseUrl } from '@/lib/admin-gateway';
import { getSettingsWorkspaceData } from '@/lib/super-admin-control-data';

export default async function SettingsPage() {
  const workspace = await getSettingsWorkspaceData().catch((error) => {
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
            <span className="eyebrow">Settings</span>
            <h1>Platform settings</h1>
          </div>
          <p className="workspace-copy">
            {workspace.message} Bring the storefront gateway online, then refresh to inspect
            environment guardrails and platform setting posture.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <section className="workspace-header">
        <div>
          <span className="eyebrow">Settings</span>
          <h1>Platform settings</h1>
        </div>
        <p className="workspace-copy">
          Environment-aware settings are now visible in super-admin with provenance, update history,
          and gateway guardrail context.
        </p>
      </section>

      <section className="metric-strip">
        <article className="metric-tile">
          <span>Total settings</span>
          <strong>{workspace.summary.total}</strong>
          <small>Stored platform settings in current environment.</small>
        </article>
        <article className="metric-tile">
          <span>Environment-backed</span>
          <strong>{workspace.summary.envBacked}</strong>
          <small>Settings currently sourced from environment variables.</small>
        </article>
        <article className="metric-tile">
          <span>Public settings</span>
          <strong>{workspace.summary.public}</strong>
          <small>Values intended to appear on public-facing surfaces.</small>
        </article>
        <article className="metric-tile">
          <span>Gateway origin</span>
          <strong>{getAdminGatewayBaseUrl()}</strong>
          <small>Current backend origin used by super-admin gateway calls.</small>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Setting inventory</span>
              <h2>Configuration posture</h2>
            </div>
          </div>

          <div className="stack-list">
            {workspace.settings.map((setting) => (
              <div key={setting.key} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{setting.label}</strong>
                  <span>{setting.description}</span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone={setting.source === 'environment' ? 'watch' : 'ready'}>
                    {setting.source}
                  </StatusBadge>
                  <small>
                    {setting.value}
                    {setting.envVar ? ` · ${setting.envVar}` : ''}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="workspace-panel">
          <div className="panel-head">
            <div>
              <span className="panel-kicker">Recent updates</span>
              <h2>Settings audit history</h2>
            </div>
            <Link href="/governance/audit" className="panel-link">
              Open audit
            </Link>
          </div>

          <div className="stack-list">
            {workspace.history.map((entry) => (
              <div key={entry.id} className="stack-row">
                <div className="stack-row-copy">
                  <strong>{entry.actor}</strong>
                  <span>{entry.keySummary}</span>
                </div>
                <div className="stack-row-meta">
                  <StatusBadge tone="audit">Settings</StatusBadge>
                  <small>{entry.createdAtLabel}</small>
                </div>
              </div>
            ))}
          </div>

          <div className="inspector-actions">
            <Link href="/overview" className="control-secondary-link">
              Back to overview
            </Link>
            <Link href="/governance/roles" className="control-primary-link">
              Open roles
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
